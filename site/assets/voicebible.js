/* Heart Turn Global: your Bible in your own voice (/your-voice-bible/). One page for the whole order, talking to the
   accounts server (accounts/voicebible.js) with the order's own link (?o=<order>&k=<key>, kept in this browser):
     1. Agree: this is your own voice
     2. Record the fourteen passages (tools/voice/RECORDING-SCRIPT.md, in the page as #vbScript), in the browser
     3. Hear three samples of Psalm 23 in your voice, and choose one, and a book of the Bible (any but Psalms)
     4. The test: that book, read in the chosen voice, to hear and download; and the offer of the whole Bible
     5. The whole Bible: watch it being made, listen as each book is finished, and download it all when it's done
   Back from Stripe (either payment) it has ?o=<order>&session=<checkout>: it claims it once (POST /vb/claim).
   Orders paid in full before the test existed skip step 4. */
(function () {
  'use strict';
  var root = document.getElementById('vb');
  if (!root) return;
  var API = (window.HTG_ACCOUNTS_URL || 'https://heartturn-accounts.onrender.com').replace(/\/$/, '');
  var BIBLE = 'https://bible.helloao.org/api/';
  // the words shown with a chapter, in the version it was read in (TAB is on this site; its notes are never shown)
  function textUrl(b, c) {
    var api = (O && O.versionApi) || 'eng_kjv';
    return (api === 'TAB' ? '/bible/tab/' : BIBLE + encodeURIComponent(api) + '/') + b + '/' + c + '.json';
  }
  function verName() {
    return (O && O.versionName) || 'King James Version';
  }
  var SCRIPT = JSON.parse(document.getElementById('vbScript').textContent);
  var KEY = 'htg.vb';
  var BOOKS =
    'GEN Genesis|EXO Exodus|LEV Leviticus|NUM Numbers|DEU Deuteronomy|JOS Joshua|JDG Judges|RUT Ruth|1SA 1 Samuel|2SA 2 Samuel|1KI 1 Kings|2KI 2 Kings|1CH 1 Chronicles|2CH 2 Chronicles|EZR Ezra|NEH Nehemiah|EST Esther|JOB Job|PSA Psalms|PRO Proverbs|ECC Ecclesiastes|SNG Song of Solomon|ISA Isaiah|JER Jeremiah|LAM Lamentations|EZK Ezekiel|DAN Daniel|HOS Hosea|JOL Joel|AMO Amos|OBA Obadiah|JON Jonah|MIC Micah|NAM Nahum|HAB Habakkuk|ZEP Zephaniah|HAG Haggai|ZEC Zechariah|MAL Malachi|MAT Matthew|MRK Mark|LUK Luke|JHN John|ACT Acts|ROM Romans|1CO 1 Corinthians|2CO 2 Corinthians|GAL Galatians|EPH Ephesians|PHP Philippians|COL Colossians|1TH 1 Thessalonians|2TH 2 Thessalonians|1TI 1 Timothy|2TI 2 Timothy|TIT Titus|PHM Philemon|HEB Hebrews|JAS James|1PE 1 Peter|2PE 2 Peter|1JN 1 John|2JN 2 John|3JN 3 John|JUD Jude|REV Revelation'
      .split('|')
      .map(function (x) {
        return [x.slice(0, 3), x.slice(4)];
      });
  var NAME = {};
  BOOKS.forEach(function (b) {
    NAME[b[0]] = b[1];
  });
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var $ = function (s, r) {
    return (r || root).querySelector(s);
  };
  var me = null; // { o, k }
  var O = null; // the order
  var V = { seg: null, rerecord: false, book: null, ch: null, pick: null, ver: null, confirm: null };
  var money = function (c) {
    return '$' + (c / 100).toFixed(c % 100 ? 2 : 0);
  };
  var free = function () {
    return O.plan === 'free';
  };
  var test = function () {
    return O.plan === 'test' || O.plan === 'free'; // a free order gets a book too
  };
  try {
    me = JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch (e) {
    me = null;
  }
  function keep() {
    try {
      localStorage.setItem(KEY, JSON.stringify(me));
    } catch (e) {
      /* this visit only */
    }
  }
  function api(method, p, body, raw) {
    var h = me ? { Authorization: 'Order ' + me.o + '.' + me.k } : {};
    if (!raw) h['Content-Type'] = 'application/json';
    else h['Content-Type'] = raw.type || 'audio/webm';
    return fetch(API + p, { method: method, headers: h, body: raw || (body ? JSON.stringify(body) : undefined) }).then(
      function (r) {
        return r.json().then(
          function (j) {
            if (!r.ok)
              throw Object.assign(new Error(j.error || 'Something went wrong. Try again.'), { status: r.status });
            return j;
          },
          function () {
            throw new Error('Our server didn’t answer. Try again in a moment.');
          }
        );
      }
    );
  }
  function notice(kind, text) {
    return '<p class="notice ' + kind + '" role="' + (kind === 'bad' ? 'alert' : 'status') + '">' + text + '</p>';
  }
  function flash(text, kind) {
    var n = $('#vbFlash');
    if (n) n.outerHTML = '<div id="vbFlash">' + notice(kind || 'bad', esc(text)) + '</div>';
  }

  /* ---------- who: the order from the address, or from this browser ---------- */
  var q = new URLSearchParams(location.search);
  var start = Promise.resolve();
  if (q.get('o') && q.get('session')) {
    root.innerHTML = '<p class="muted">Confirming your payment…</p>';
    var tries = 0;
    var claim = function () {
      return api('POST', '/vb/claim', { o: q.get('o'), session: q.get('session') }).catch(function (e) {
        if (e.status === 402 && ++tries < 8)
          return new Promise(function (ok) {
            setTimeout(ok, 3000);
          }).then(claim);
        throw e;
      });
    };
    start = claim().then(function (j) {
      me = { o: q.get('o'), k: j.key };
      keep();
      history.replaceState(null, '', location.pathname + '?o=' + me.o + '&k=' + me.k);
    });
  } else if (q.get('o') && q.get('k')) {
    me = { o: q.get('o'), k: q.get('k') };
    keep();
  }
  var cancelled = q.get('cancelled') === '1';
  start
    .then(function () {
      if (!me) {
        root.innerHTML = notice(
          'wait',
          'Open the link in your email to come back to your order. Haven’t ordered yet? <a href="/hear-your-voice-read-the-bible/">Here’s how it works</a>.'
        );
        return;
      }
      return load();
    })
    .catch(function (e) {
      root.innerHTML = notice(
        'bad',
        esc(e.message) +
          ' If this keeps happening, email <a href="mailto:info@heartturnglobal.org">info@heartturnglobal.org</a>.'
      );
    });

  var pollT = null;
  function load() {
    clearTimeout(pollT);
    return api('GET', '/vb/order').then(function (j) {
      O = j.order;
      draw();
      if (cancelled && O.status === 'book_ready')
        flash('No payment was taken. Order the whole Bible whenever you’re ready.', 'wait');
      cancelled = false;
      if (/_queued$|_running$|^review$/.test(O.status))
        pollT = setTimeout(function () {
          if (!recording()) load().catch(function () {});
        }, 30000);
    });
  }

  /* ---------- the page ---------- */
  // the test's book: being made, ready, or held for review
  function bookStage() {
    return (
      test() &&
      !O.bible &&
      (/^book_/.test(O.status) ||
        (O.status === 'review' && O.reviewing === 'book') ||
        (O.status === 'failed' && !!O.book))
    );
  }
  function stepOf() {
    if (!O.consent) return 1;
    if (O.status === 'paid' || O.status === 'recorded' || V.rerecord) return 2;
    if (/^samples_/.test(O.status)) return 3;
    if (!test()) return 4;
    return bookStage() ? 4 : 5;
  }
  function steps() {
    var s = stepOf();
    return (
      '<ol class="vb-steps">' +
      (test() ? ['Agree', 'Record', 'Choose', 'Your book', 'Whole Bible'] : ['Agree', 'Record', 'Choose', 'Your Bible'])
        .map(function (t, i) {
          return (
            '<li class="' +
            (i + 1 < s ? 'done' : i + 1 === s ? 'now' : '') +
            '"' +
            (i + 1 === s ? ' aria-current="step"' : '') +
            '><b>' +
            (i + 1) +
            '</b>' +
            t +
            '</li>'
          );
        })
        .join('') +
      '</ol><div id="vbFlash"></div>'
    );
  }
  function draw() {
    var s = stepOf(),
      h = steps();
    if (O.status === 'refunded') h += notice('wait', 'This order was refunded, and your recordings were deleted.');
    else if (s === 1) h += consentHtml();
    else if (s === 2) h += recordHtml();
    else if (O.status === 'samples_queued' || O.status === 'samples_running')
      h += waitHtml(
        'Your samples are being made',
        'Psalm 23, read in your voice three ways. It takes about 20 to 30 minutes' +
          (O.queued > 1 ? ' (there are ' + (O.queued - 1) + ' ahead of you)' : '') +
          '. We’ll email you when they’re ready; you can close this page.'
      );
    else if (O.status === 'samples_ready') h += samplesHtml();
    else if (O.status === 'failed')
      h += notice(
        'wait',
        'Our computers had trouble with your order. Pastor Anthony has been told and is looking at it himself; we’ll email you as soon as it’s moving again.'
      );
    else h += bibleHtml();
    root.innerHTML = h;
    bind();
  }
  function waitHtml(t, text) {
    return (
      '<section class="vb-card vb-wait"><div class="vb-spin" aria-hidden="true"></div><h2 class="d-s">' +
      esc(t) +
      '</h2><p>' +
      esc(text) +
      '</p></section>'
    );
  }

  /* 1. agree */
  function consentHtml() {
    return (
      '<section class="vb-card"><h2 class="d-s">First, your agreement</h2><p>Please read each one and check it. Your name, typed below, is your signature. (<a href="/voice-bible-terms/" target="_blank" rel="noopener">The full terms</a>.)</p>' +
      '<form id="vbConsent" class="form-grid" novalidate>' +
      (O.agree || [])
        .map(function (a) {
          return (
            '<div class="field full"><label class="check vb-agree"><input type="checkbox" data-agree="' +
            esc(a.k) +
            '"> <span>' +
            esc(a.t) +
            '</span></label></div>'
          );
        })
        .join('') +
      '<div class="field full"><label for="vbName">Your full name (your signature)</label><input class="input" id="vbName" autocomplete="name" value="' +
      esc(O.name || '') +
      '"></div><div class="btn-row"><button class="btn btn-ink" type="submit">I agree</button></div></form></section>'
    );
  }

  /* 2. record */
  var REC = null; // { stream, rec, chunks, t0, raf, ctx, an, peak, clip, lvl }
  var TAKE = null; // { blob, url, secs, warn }
  function recording() {
    return !!(REC && REC.rec && REC.rec.state === 'recording');
  }
  function recordHtml() {
    var have = O.recs || {},
      n = Object.keys(have).length;
    if (V.seg == null) {
      V.seg = 1;
      for (var i = 1; i <= O.segments; i++)
        if (!have[i]) {
          V.seg = i;
          break;
        }
    }
    var seg = SCRIPT[V.seg - 1];
    var done = n >= O.segments;
    return (
      '<section class="vb-card vb-rec"><div class="vb-rec-h"><h2 class="d-s">Record your voice</h2><p class="vb-count"><b>' +
      n +
      '</b> of ' +
      O.segments +
      ' passages</p></div>' +
      (O.recProblem
        ? notice(
            'bad',
            'We couldn’t make your samples from the last recordings: ' +
              esc(O.recProblem) +
              '. Record the passages again in a quiet room.'
          )
        : '') +
      '<details class="vb-tips"' +
      (n ? '' : ' open') +
      '><summary>Before you start: how to sound your best</summary><ul><li>A quiet, soft room: carpet, curtains, a sofa or a closet of clothes. No fans, air conditioning, music or TV.</li><li>Hold your phone or sit at your computer about <b>6–8 inches (15–20 cm)</b> from your mouth, a little to one side. Keep the same place every time.</li><li>Use earbuds or headphones only to listen back, not to record.</li><li>Read at a natural, unhurried pace, warmly, the way you’d read to your family. If you stumble, pause and read the sentence again. Keep going; the computer picks the clean parts.</li><li>Wait two seconds before you start each passage.</li></ul></details>' +
      '<div class="vb-segs" role="list">' +
      SCRIPT.map(function (s) {
        return (
          '<button type="button" role="listitem" class="vb-seg' +
          (have[s.n] ? ' ok' : '') +
          (s.n === V.seg ? ' on' : '') +
          '" data-seg="' +
          s.n +
          '" aria-label="Passage ' +
          s.n +
          (have[s.n] ? ', recorded' : '') +
          '">' +
          s.n +
          '</button>'
        );
      }).join('') +
      '</div>' +
      '<article class="vb-script"><h3>' +
      V.seg +
      '. ' +
      esc(seg.title) +
      '</h3><div class="vb-text">' +
      seg.html +
      '</div></article>' +
      '<div class="vb-recbar"><div class="vb-meter" aria-hidden="true"><i id="vbLvl"></i></div><span class="vb-time" id="vbTime">' +
      (have[V.seg] ? 'Recorded (' + fmt(have[V.seg].secs) + ')' : 'Not recorded yet') +
      '</span><div class="btn-row" id="vbBtns">' +
      recButtons() +
      '</div></div><p class="vb-warn" id="vbWarn" role="status"></p>' +
      (done || V.rerecord
        ? '<div class="vb-next">' +
          (V.rerecord
            ? '<p>When you’ve recorded the passages you want again, make new samples.</p>'
            : '<p><b>All ' + O.segments + ' passages are in.</b> Next: hear yourself read Psalm 23.</p>') +
          '<button type="button" class="btn btn-ink" data-act="samples">Make my samples</button>' +
          (V.rerecord && O.status === 'samples_ready'
            ? ' <button type="button" class="btn btn-line" data-act="back">Back to my samples</button>'
            : '') +
          '</div>'
        : '') +
      '</section>'
    );
  }
  function recButtons() {
    if (recording()) return '<button type="button" class="btn btn-ink vb-stop" data-act="stop">■ Stop</button>';
    if (TAKE)
      return (
        '<audio controls src="' +
        TAKE.url +
        '" class="vb-take"></audio><button type="button" class="btn btn-ink" data-act="keep">Keep this</button><button type="button" class="btn btn-line" data-act="again">Record again</button>'
      );
    var have = (O.recs || {})[V.seg];
    return (
      '<button type="button" class="btn btn-ink vb-recbtn" data-act="rec">● ' +
      (have ? 'Record again' : 'Record') +
      '</button>' +
      (have ? '<button type="button" class="btn btn-line" data-act="listen">Listen to it</button>' : '')
    );
  }
  function fmt(s) {
    s = Math.round(s || 0);
    return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
  }
  function mime() {
    var c = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
    for (var i = 0; i < c.length; i++)
      if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(c[i])) return c[i];
    return '';
  }
  function startRec() {
    if (!navigator.mediaDevices || !window.MediaRecorder)
      return flash('This browser can’t record. Try Chrome, Edge or Safari, on a phone or a computer.');
    navigator.mediaDevices
      .getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 },
      })
      .then(function (stream) {
        var m = mime();
        var rec = new MediaRecorder(stream, m ? { mimeType: m, audioBitsPerSecond: 128000 } : undefined);
        REC = { stream: stream, rec: rec, chunks: [], t0: Date.now(), peak: 0, clip: 0, frames: 0, loud: 0 };
        rec.ondataavailable = function (e) {
          if (e.data && e.data.size) REC.chunks.push(e.data);
        };
        rec.onstop = finished;
        // the level, and too loud / too quiet
        try {
          var ctx = new (window.AudioContext || window.webkitAudioContext)();
          var an = ctx.createAnalyser();
          an.fftSize = 2048;
          ctx.createMediaStreamSource(stream).connect(an);
          REC.ctx = ctx;
          var buf = new Float32Array(an.fftSize);
          var tick = function () {
            if (!REC || REC.rec.state !== 'recording') return;
            an.getFloatTimeDomainData(buf);
            var pk = 0,
              sum = 0;
            for (var i = 0; i < buf.length; i++) {
              var a = Math.abs(buf[i]);
              if (a > pk) pk = a;
              sum += a * a;
            }
            var rms = Math.sqrt(sum / buf.length);
            REC.frames++;
            if (pk > 0.98) REC.clip++;
            if (rms > 0.02) REC.loud++;
            var lvl = document.getElementById('vbLvl');
            if (lvl) {
              lvl.style.width = Math.min(100, Math.round(Math.sqrt(rms) * 220)) + '%';
              lvl.className = pk > 0.98 ? 'hot' : '';
            }
            var tm = document.getElementById('vbTime');
            if (tm) tm.textContent = 'Recording ' + fmt((Date.now() - REC.t0) / 1000);
            REC.raf = requestAnimationFrame(tick);
          };
          REC.raf = requestAnimationFrame(tick);
        } catch (e) {
          /* no meter: it still records */
        }
        rec.start(1000);
        drawBar();
      })
      .catch(function () {
        flash(
          'We need your microphone. Allow it when your browser asks (or in its settings for this site), then press Record again.'
        );
      });
  }
  function stopRec() {
    if (REC && REC.rec.state === 'recording') REC.rec.stop();
  }
  function finished() {
    var r = REC;
    REC = null;
    r.stream.getTracks().forEach(function (t) {
      t.stop();
    });
    if (r.ctx) r.ctx.close().catch(function () {});
    var blob = new Blob(r.chunks, { type: r.rec.mimeType || 'audio/webm' });
    var secs = (Date.now() - r.t0) / 1000;
    var warn = '';
    if (secs < 40) warn = 'That was short. Read the whole passage: most take about two minutes.';
    else if (r.frames && r.clip / r.frames > 0.01)
      warn =
        'Some of that was too loud and may crackle. Move a little further from the microphone, or speak a little softer, and record it again.';
    else if (r.frames && r.loud / r.frames < 0.25)
      warn = 'That was very quiet. Move a little closer to the microphone, or speak up a little.';
    TAKE = { blob: blob, url: URL.createObjectURL(blob), secs: secs, warn: warn };
    drawBar();
  }
  function drawBar() {
    var b = document.getElementById('vbBtns');
    if (b) b.innerHTML = recButtons();
    var w = document.getElementById('vbWarn');
    if (w) w.textContent = TAKE && TAKE.warn ? TAKE.warn : '';
    var tm = document.getElementById('vbTime');
    if (tm && TAKE) tm.textContent = 'Your take: ' + fmt(TAKE.secs) + '. Listen, then keep it or record again.';
    bind();
  }
  function keepTake() {
    var t = TAKE;
    var b = $('[data-act="keep"]');
    if (b) {
      b.disabled = true;
      b.textContent = 'Saving…';
    }
    api('POST', '/vb/rec?seg=' + V.seg + '&secs=' + Math.round(t.secs), null, t.blob)
      .then(function (j) {
        URL.revokeObjectURL(t.url);
        TAKE = null;
        O = j.order;
        // on to the next passage not yet recorded
        var next = null;
        for (var i = 1; i <= O.segments; i++)
          if (!O.recs[i]) {
            next = i;
            break;
          }
        V.seg = next || V.seg;
        draw();
        window.scrollTo({ top: root.getBoundingClientRect().top + window.scrollY - 20, behavior: 'smooth' });
      })
      .catch(function (e) {
        flash(e.message + ' Your take is still here: press Keep this again.');
        if (b) {
          b.disabled = false;
          b.textContent = 'Keep this';
        }
      });
  }

  /* 3. choose */
  var SAMPLE_URL = {};
  function bookOptions(sel) {
    return (O.books || [])
      .map(function (b) {
        return (
          '<option value="' + esc(b.code) + '"' + (b.code === sel ? ' selected' : '') + '>' + esc(b.name) + '</option>'
        );
      })
      .join('');
  }
  // why the NIV, NASB, NKJV and ESV can't be recorded in your voice (3 Dec 2026, Pastor Anthony: tell them "why they
  // can't record their voice and have it played to them in those versions"; the same facts as the Bible app's note,
  // bible/src/app/21-listening.js licNoAudioNote)
  function whyNotHtml() {
    return (
      '<details class="vb-whynot"><summary>Why not the NIV, NASB, NKJV or ESV?</summary>' +
      '<p>We love those translations, and you can read and compare them in our Bible app. But their publishers don’t allow their words to be turned into audio, by a computer voice or by someone recording their own reading, without their permission.</p>' +
      '<p>The NIV, NASB and NKJV come to us through API.Bible, run by the American Bible Society, whose public terms say: <q>Text may not be used to create audio content or vice versa, except as expressly permitted in the API.Bible Terms &amp; Conditions or an applicable IP Holder license.</q> (<a href="https://api.bible/terms-and-conditions" target="_blank" rel="noopener">API.Bible, Terms and Conditions</a>). We requested permission from the publisher in writing, and we were denied. The ESV’s publisher, Crossway, allows audio of no more than 500 verses without a formal license (<a href="https://www.crossway.org/support/esv-bible-permissions/" target="_blank" rel="noopener">Crossway, ESV permissions</a>), far short of a whole book.</p>' +
      '<h3 class="vb-h">Who holds the rights</h3>' +
      '<ul class="vb-who">' +
      '<li><b>API.Bible</b> is run by the <b>American Bible Society</b> (Philadelphia). It licenses the NIV, NASB and NKJV to websites like ours on the publishers’ behalf; its terms name the American Bible Society as “the provider of the API.” It doesn’t own these translations: in its own words, “Scripture translations are the intellectual property of various publishers and license owners,” and it must “get special permission from the various publishers first.” Audio needs “special licensing” on top of that.</li>' +
      '<li><b>NIV:</b> copyright Biblica, Inc.; published in the United States by Zondervan, part of HarperCollins Christian Publishing.</li>' +
      '<li><b>NASB:</b> copyright The Lockman Foundation (La Habra, California).</li>' +
      '<li><b>NKJV:</b> copyright Thomas Nelson, part of HarperCollins Christian Publishing (Nashville).</li>' +
      '<li><b>ESV:</b> copyright Crossway, a publishing ministry of Good News Publishers. Crossway licenses the ESV itself, not through API.Bible, and its own recording of the ESV is what plays in our Bible app.</li>' +
      '</ul>' +
      '<p class="muted">Sources: <a href="https://api.bible/terms-and-conditions" target="_blank" rel="noopener">API.Bible Terms</a>, <a href="https://docs.api.bible/common-questions" target="_blank" rel="noopener">API.Bible common questions</a>, <a href="https://docs.api.bible/guides/audio-bibles" target="_blank" rel="noopener">API.Bible audio Bibles</a>, <a href="https://www.harpercollinschristian.com/permissions/" target="_blank" rel="noopener">HarperCollins Christian permissions</a>, <a href="https://www.lockman.org/" target="_blank" rel="noopener">The Lockman Foundation</a>, <a href="https://www.crossway.org/support/esv-bible-permissions/" target="_blank" rel="noopener">Crossway permissions</a>.</p>' +
      '<p>We aren’t here to accuse anyone, but we owe you the reason. We believe a Bible translation is meant to carry God’s Word as far as it can go, and we respectfully ask the publishers to allow free ministries like ours to read their versions aloud, and to act against anyone who abuses that freedom rather than banning it for everyone.</p>' +
      '<p>Meanwhile, we have our own accurate and easy-to-read Bible, The Accurate Bible (TAB), built for the English we speak today, and it’s free to record in your voice, as is the King James Version.</p></details>'
    );
  }
  function versionOptions(sel) {
    return (O.versions || [])
      .map(function (v) {
        return (
          '<option value="' +
          esc(v.id) +
          '"' +
          (v.id === sel ? ' selected' : '') +
          '>' +
          esc(v.name + (v.id === 'KJV' ? '' : ' (' + v.id + ')')) +
          '</option>'
        );
      })
      .join('');
  }
  function pickedVersion() {
    var id = V.ver || O.version || 'KJV';
    var v = (O.versions || []).filter(function (x) {
      return x.id === id;
    })[0];
    return v || { id: O.version || 'KJV', name: verName() };
  }
  function pickedBook() {
    var code = V.pick || (O.book && O.book.code) || 'JHN';
    var b = (O.books || []).filter(function (x) {
      return x.code === code;
    })[0];
    return b || (O.books || [])[0] || { code: code, name: NAME[code] || code };
  }
  function samplesHtml() {
    var bk = test() ? pickedBook() : null;
    return (
      '<section class="vb-card"><h2 class="d-s">Hear yourself read Psalm 23' +
      '</h2><p>The same voice, yours, read three ways. Listen to each, then choose the one you want' +
      (test() ? ', and the book of the Bible you’d like to hear in it first' : ' for the whole Bible') +
      '. If none sounds like you, record any passage again and make new samples' +
      (O.sampleRuns < 3 ? '' : ' (you’ve used all three tries; write to us and we’ll help)') +
      '.</p>' +
      (test()
        ? '<div class="vb-pick"><label for="vbPickBook">Your book</label><select class="input" id="vbPickBook" aria-describedby="vbPickHelp">' +
          bookOptions(bk.code) +
          '</select></div>'
        : '') +
      (O.versions && O.versions.length > 1
        ? '<div class="vb-pick"><label for="vbPickVer">Bible version</label><select class="input" id="vbPickVer" aria-describedby="vbPickHelp">' +
          versionOptions(pickedVersion().id) +
          '</select></div>'
        : '') +
      (test() || (O.versions && O.versions.length > 1)
        ? '<p class="muted" id="vbPickHelp">' +
          (test()
            ? 'We read that whole book in the voice you choose, for you to hear and keep. Any book but Psalms (it’s too long for a test; it comes with the whole Bible). '
            : '') +
          'The King James Version, unless you’d rather have another Bible that’s free to record' +
          (test() ? '; your whole Bible is read in the same one' : '') +
          '. (The samples are Psalm 23 in the King James Version.)</p>'
        : '') +
      whyNotHtml() +
      (V.confirm != null && O.styles[V.confirm] ? confirmHtml(bk) : '') +
      '<div class="vb-samples">' +
      O.styles
        .map(function (s) {
          return (
            '<div class="vb-sample"><h3>' +
            esc(s.name) +
            '</h3><p class="muted">' +
            esc(s.about) +
            '</p><audio controls preload="none" data-sample="' +
            s.n +
            '"></audio><button type="button" class="btn btn-ink" data-choose="' +
            s.n +
            '">Choose ' +
            esc(s.name) +
            '</button></div>'
          );
        })
        .join('') +
      '</div>' +
      (O.sampleRuns < 3
        ? '<p><button type="button" class="btn btn-line" data-act="rerecord">Record some passages again</button></p>'
        : '') +
      '</section>'
    );
  }
  // asked on the page, not in a browser dialog: the voice is locked in once the reading starts
  function confirmHtml(bk) {
    var st = O.styles[V.confirm];
    return (
      '<div class="notice wait vb-confirm" role="group" aria-labelledby="vbConfirmQ"><p id="vbConfirmQ"><b>' +
      (bk
        ? 'Read ' + esc(bk.name) + ' (' + esc(pickedVersion().name) + ') in the “' + esc(st.name) + '” voice?'
        : 'Read the whole Bible (' + esc(pickedVersion().name) + ') in the “' + esc(st.name) + '” voice?') +
      '</b> ' +
      'Once it starts, your choice of voice' +
      (bk ? '' : ' and version') +
      ' is locked in' +
      (bk ? '; you can still change the book and the version until the reading starts.' : '.') +
      '</p><div class="btn-row"><button type="button" class="btn btn-ink" data-act="go">Yes, ' +
      (bk ? 'read ' + esc(bk.name) : 'read the whole Bible') +
      '</button><button type="button" class="btn btn-line" data-act="nogo">Not yet</button></div></div>'
    );
  }

  /* 4. the Bible */
  function bibleHtml() {
    var have = O.chapters || [],
      set = {};
    have.forEach(function (k) {
      set[k] = 1;
    });
    var h = '';
    var bk = O.book || { name: 'your book', chapters: 1 };
    var ahead = function () {
      return O.queued > 1 ? ' (there ' + (O.queued === 2 ? 'is 1' : 'are ' + (O.queued - 1)) + ' ahead of you)' : '';
    };
    var prog = function (p, total) {
      var t = p.total || total,
        pct = Math.round((100 * (p.done || 0)) / (t || 1));
      return (
        '<div class="vb-prog" role="progressbar" aria-label="Chapters made" aria-valuemin="0" aria-valuemax="' +
        t +
        '" aria-valuenow="' +
        (p.done || 0) +
        '"><i style="width:' +
        pct +
        '%"></i></div><p class="muted"><b>' +
        (p.done || 0) +
        '</b> of ' +
        t +
        ' chapters (' +
        pct +
        '%). Listen to any that are finished below.</p>'
      );
    };
    if (O.status === 'book_queued' || O.status === 'book_running') {
      h +=
        '<section class="vb-card"><h2 class="d-s">' +
        esc(bk.name) +
        ' is being made</h2><p>' +
        (O.status === 'book_queued'
          ? 'It starts in a few minutes' + ahead() + '.'
          : 'The whole book of ' +
            esc(bk.name) +
            ' (' +
            esc(verName()) +
            '), read in your voice. It usually takes a few hours (a long book takes longer); we’ll email you when it’s ready.') +
        '</p>' +
        prog(O.progress || { done: have.length }, bk.chapters) +
        (O.status === 'book_queued' && O.books
          ? '<form class="vb-pick" id="vbChange"><label for="vbChangeBook">Rather hear another book?</label><select class="input" id="vbChangeBook">' +
            bookOptions(bk.code) +
            '</select>' +
            (O.versions && O.versions.length > 1
              ? '<label for="vbChangeVer">Version</label><select class="input" id="vbChangeVer">' +
                versionOptions(O.version) +
                '</select>'
              : '') +
            '<button class="btn btn-line" type="submit">Change</button></form>'
          : '') +
        '</section>';
    } else if (O.status === 'book_ready') {
      h +=
        '<section class="vb-card vb-done"><h2 class="d-s">' +
        esc(bk.name) +
        ', in your voice</h2><p>The whole book of ' +
        esc(bk.name) +
        ' (' +
        esc(verName()) +
        '), read in your voice, with each verse lighting up as it’s read. Listen below, and download it to keep.</p><div class="btn-row">' +
        (O.bookZip
          ? '<button type="button" class="btn btn-line" data-act="zip" data-what="book">Download ' +
            esc(bk.name + ' (' + (O.version || 'KJV') + ')') +
            '</button>'
          : '') +
        '</div></section>' +
        (free()
          ? '<section class="vb-card vb-offer-more"><h2 class="d-s">Love it? The entire Bible in your voice</h2><p>Every one of the 1,189 chapters of the ' +
            esc(verName()) +
            ', Genesis to Revelation, read in this same voice. ' +
            esc(bk.name) +
            ' is yours to keep either way.</p><div class="btn-row"><a class="btn btn-ink" href="/hear-your-voice-read-the-bible/#ask">Contact us about getting the entire Bible in your voice</a></div></section>'
          : '') +
        (free()
          ? ''
          : '<section class="vb-card vb-offer-more"><h2 class="d-s">Love it? Hear the whole Bible in this voice</h2><p>Every one of the 1,189 chapters of the ' +
            esc(verName()) +
            ', Genesis to Revelation, read in this same voice, in about two days. ' +
            esc(bk.name) +
            ' is kept as it is, not read again. If it isn’t for you, there’s nothing more to pay, and ' +
            esc(bk.name) +
            ' is yours to keep.</p><p class="vb-disclaimer">The whole Bible is read the same way as ' +
            esc(bk.name) +
            ': we can’t guarantee every verse will sound identical to you, but in our experience it gets extraordinarily close. Listen to your book first: the whole Bible will sound like it.</p><div class="btn-row"><button type="button" class="btn btn-ink" data-act="finish">Read the whole Bible in this voice: ' +
            esc(money((O.prices && O.prices.rest) || 22500)) +
            '</button></div><p class="muted vb-small"><b>All sales are final.</b> Secure checkout by Stripe. ' +
            esc(money((O.prices && O.prices.total) || 25000)) +
            ' in all, with your test.</p></section>');
    } else if (O.status === 'bible_queued' || O.status === 'bible_running') {
      h +=
        '<section class="vb-card"><h2 class="d-s">Your Bible is being made</h2><p>' +
        (O.status === 'bible_queued'
          ? 'It starts in a few minutes' + ahead() + '.'
          : 'Every chapter of the ' +
            esc(verName()) +
            ', read in your voice. It takes about two days; we’ll email you when it’s done.') +
        '</p>' +
        prog(O.progress || { done: have.length }, 1189) +
        '</section>';
    } else if (O.status === 'review' && O.reviewing === 'book') {
      h +=
        '<section class="vb-card"><h2 class="d-s">Almost done</h2><p>Every chapter of ' +
        esc(bk.name) +
        ' is made. Pastor Anthony is listening through it before it goes to you; you’ll have an email soon.</p></section>';
    } else if (O.status === 'review') {
      h +=
        '<section class="vb-card"><h2 class="d-s">Almost done</h2><p>Every chapter is made. Pastor Anthony is listening through a few before it goes to you; you’ll have an email soon.</p></section>';
    } else if (O.status === 'delivered') {
      h +=
        '<section class="vb-card vb-done"><h2 class="d-s">Your Bible, in your voice</h2><p>Every chapter of the ' +
        esc(verName()) +
        ', read in your voice. Listen here, share this page’s link with your family, or download every chapter.</p><div class="btn-row">' +
        (O.zip
          ? '<button type="button" class="btn btn-ink" data-act="zip">Download every chapter, ' +
            esc(O.version || 'KJV') +
            ' (about 3 GB)</button>'
          : '') +
        '<button type="button" class="btn btn-line" data-act="share">Copy the link for your family</button></div></section>';
    }
    if (have.length) {
      var books = BOOKS.filter(function (b) {
        return have.some(function (k) {
          return k.indexOf(b[0] + '/') === 0;
        });
      });
      if (
        !V.book ||
        !books.some(function (b) {
          return b[0] === V.book;
        })
      )
        V.book = books[0][0];
      var chs = have
        .filter(function (k) {
          return k.indexOf(V.book + '/') === 0;
        })
        .map(function (k) {
          return +k.split('/')[1];
        })
        .sort(function (a, b) {
          return a - b;
        });
      h +=
        '<section class="vb-card vb-player"><h2 class="d-s">Listen</h2><div class="vb-pick"><label for="vbBook">Book</label><select class="input" id="vbBook">' +
        books
          .map(function (b) {
            return (
              '<option value="' + b[0] + '"' + (b[0] === V.book ? ' selected' : '') + '>' + esc(b[1]) + '</option>'
            );
          })
          .join('') +
        '</select></div><div class="vb-chs">' +
        chs
          .map(function (c) {
            return (
              '<button type="button" data-ch="' +
              c +
              '"' +
              (V.ch === c ? ' aria-current="true"' : '') +
              '>' +
              c +
              '</button>'
            );
          })
          .join('') +
        '</div><div id="vbNow"></div></section>';
    }
    return h;
  }
  var AUD = null;
  function play(b, c) {
    V.book = b;
    V.ch = c;
    var box = $('#vbNow');
    box.innerHTML = '<p class="muted">Loading ' + esc(NAME[b] + ' ' + c) + '…</p>';
    Promise.all([
      api('GET', '/vb/play?b=' + b + '&c=' + c),
      fetch(textUrl(b, c))
        .then(function (r) {
          return r.ok ? r.json() : null;
        })
        .catch(function () {
          return null;
        }),
    ]).then(
      function (x) {
        var j = x[0],
          t = x[1],
          verses = [];
        ((t && t.chapter && t.chapter.content) || []).forEach(function (p) {
          if (p.type === 'verse')
            verses.push({
              v: p.number,
              text: (p.content || [])
                .map(function (s) {
                  return typeof s === 'string' ? s : (s && s.text) || '';
                })
                .join(' ')
                .replace(/\s+/g, ' ')
                .trim(),
            });
        });
        box.innerHTML =
          '<h3>' +
          esc((b === 'PSA' ? 'Psalm' : NAME[b]) + ' ' + c) +
          ' <small class="muted">' +
          esc(O.version || 'KJV') +
          '</small></h3><audio controls autoplay src="' +
          esc(j.url) +
          '" id="vbAudio" class="vb-audio"></audio><div class="vb-read">' +
          verses
            .map(function (v) {
              return '<p data-v="' + v.v + '"><sup>' + v.v + '</sup> ' + esc(v.text) + '</p>';
            })
            .join('') +
          '</div>';
        AUD = $('#vbAudio');
        var tm = (j.timings && j.timings.verses) || [];
        var last = 0;
        AUD.addEventListener('timeupdate', function () {
          var at = AUD.currentTime,
            cur = 0;
          for (var i = 0; i < tm.length; i++) if (at >= tm[i].start - 0.05) cur = tm[i].v;
          if (cur === last) return;
          last = cur;
          Array.prototype.forEach.call(box.querySelectorAll('.vb-read p'), function (p) {
            var on = +p.getAttribute('data-v') === cur;
            p.classList.toggle('on', on);
            if (on && !document.hidden) p.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          });
        });
        AUD.addEventListener('ended', function () {
          var next = (O.chapters || []).indexOf(b + '/' + (c + 1)) >= 0 ? [b, c + 1] : null;
          if (next) play(next[0], next[1]);
        });
        Array.prototype.forEach.call(root.querySelectorAll('.vb-chs button'), function (x) {
          if (+x.getAttribute('data-ch') === c) x.setAttribute('aria-current', 'true');
          else x.removeAttribute('aria-current');
        });
      },
      function (e) {
        box.innerHTML = notice('bad', esc(e.message));
      }
    );
  }

  /* ---------- what the buttons do ---------- */
  function bind() {
    var f = $('#vbConsent');
    if (f && !f._b) {
      f._b = 1;
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var body = { name: $('#vbName').value };
        Array.prototype.forEach.call(root.querySelectorAll('[data-agree]'), function (x) {
          body[x.getAttribute('data-agree')] = x.checked;
        });
        api('POST', '/vb/consent', body).then(
          function (j) {
            O = j.order;
            draw();
          },
          function (e) {
            flash(e.message);
          }
        );
      });
    }
    var pk = $('#vbPickBook');
    if (pk && !pk._b) {
      pk._b = 1;
      pk.addEventListener('change', function () {
        V.pick = pk.value;
        if (V.confirm != null) draw();
      });
    }
    var pv = $('#vbPickVer');
    if (pv && !pv._b) {
      pv._b = 1;
      pv.addEventListener('change', function () {
        V.ver = pv.value;
        if (V.confirm != null) draw();
      });
    }
    var cf = $('#vbChange');
    if (cf && !cf._b) {
      cf._b = 1;
      cf.addEventListener('submit', function (e) {
        e.preventDefault();
        var btn = cf.querySelector('button');
        btn.disabled = true;
        var cv = $('#vbChangeVer');
        api('POST', '/vb/book', { book: $('#vbChangeBook').value, version: cv ? cv.value : O.version }).then(
          function (j) {
            O = j.order;
            draw();
            flash('Changed: we’ll read ' + O.book.name + ' (' + O.versionName + ').', 'ok');
          },
          function (e) {
            btn.disabled = false;
            flash(e.message);
            load().catch(function () {});
          }
        );
      });
    }
    var bk = $('#vbBook');
    if (bk && !bk._b) {
      bk._b = 1;
      bk.addEventListener('change', function () {
        V.book = bk.value;
        V.ch = null;
        draw();
      });
    }
    Array.prototype.forEach.call(root.querySelectorAll('audio[data-sample]'), function (a) {
      if (a._b) return;
      a._b = 1;
      a.addEventListener('play', function () {
        Array.prototype.forEach.call(root.querySelectorAll('audio[data-sample]'), function (o) {
          if (o !== a) o.pause();
        });
      });
      var n = a.getAttribute('data-sample');
      var set = function (u) {
        if (!a.src) a.src = u;
      };
      if (SAMPLE_URL[n]) set(SAMPLE_URL[n]);
      else
        api('GET', '/vb/sample?n=' + n).then(function (j) {
          SAMPLE_URL[n] = j.url;
          set(j.url);
        });
    });
  }
  root.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var a = b.getAttribute('data-act');
    if (b.hasAttribute('data-seg')) {
      if (recording()) return;
      if (TAKE && !window.confirm('Leave this take without keeping it?')) return;
      TAKE = null;
      V.seg = +b.getAttribute('data-seg');
      draw();
    } else if (a === 'rec') startRec();
    else if (a === 'stop') stopRec();
    else if (a === 'again') {
      if (TAKE) URL.revokeObjectURL(TAKE.url);
      TAKE = null;
      startRec();
    } else if (a === 'keep') keepTake();
    else if (a === 'listen')
      api('GET', '/vb/rec?seg=' + V.seg).then(function (j) {
        var au = new Audio(j.url);
        au.play().catch(function () {});
      });
    else if (a === 'samples') {
      b.disabled = true;
      api('POST', '/vb/samples').then(
        function (j) {
          V.rerecord = false;
          O = j.order;
          draw();
          load().catch(function () {});
        },
        function (e) {
          b.disabled = false;
          flash(e.message);
        }
      );
    } else if (a === 'rerecord') {
      V.rerecord = true;
      V.seg = 1;
      draw();
    } else if (a === 'back') {
      V.rerecord = false;
      draw();
    } else if (b.hasAttribute('data-choose')) {
      V.confirm = +b.getAttribute('data-choose');
      draw();
      var go = $('[data-act="go"]');
      if (go) go.focus();
    } else if (a === 'nogo') {
      var back = V.confirm;
      V.confirm = null;
      draw();
      var cb = $('[data-choose="' + back + '"]');
      if (cb) cb.focus();
    } else if (a === 'go') {
      var body = { n: V.confirm };
      body.version = pickedVersion().id;
      if (test()) body.book = pickedBook().code;
      b.disabled = true;
      api('POST', '/vb/choose', body).then(
        function (j) {
          V.confirm = null;
          O = j.order;
          draw();
          load().catch(function () {});
        },
        function (e) {
          b.disabled = false;
          flash(e.message);
        }
      );
    } else if (a === 'finish') {
      b.disabled = true;
      b.textContent = 'Opening checkout…';
      api('POST', '/vb/finish').then(
        function (j) {
          location.href = j.url;
        },
        function (e) {
          b.disabled = false;
          b.textContent = 'Read the whole Bible in this voice: ' + money((O.prices && O.prices.rest) || 22500);
          flash(e.message);
        }
      );
    } else if (b.hasAttribute('data-ch')) play(V.book, +b.getAttribute('data-ch'));
    else if (a === 'zip')
      api('GET', '/vb/download' + (b.getAttribute('data-what') === 'book' ? '?what=book' : '')).then(
        function (j) {
          location.href = j.url;
        },
        function (e) {
          flash(e.message);
        }
      );
    else if (a === 'share') {
      var link = location.origin + location.pathname + '?o=' + me.o + '&k=' + me.k;
      (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject())
        .then(function () {
          flash('Link copied. Anyone with it can listen, so share it with family you trust.', 'ok');
        })
        .catch(function () {
          window.prompt('Copy this link for your family:', link);
        });
    }
  });
  window.addEventListener('beforeunload', function (e) {
    if (recording() || TAKE) {
      e.preventDefault();
      e.returnValue = '';
    }
  });
})();
