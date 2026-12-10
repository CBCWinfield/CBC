/* The app's bridge for heartturnglobal.org pages: window.HTGNative, in the iOS app "Heart Turn" and (since 1.1.0) the
   Android app (android-bible/, the same file, copied into the app by its build).
   Added by the app at the start of every page of the site (main frame only); the app answers only the site over https.
   iOS: window.webkit.messageHandlers.htg (a reply handler). Android: window.HTGAndroid, the app's web message listener,
   which the app gives to the site's own addresses only (WebViewCompat.addWebMessageListener's origin rules); its
   answers and the player's events come back as messages ({ id, result | error } or { event, detail }).
   Every call returns a Promise:
     HTGNative.registerPush()          -> { platform: 'ios', token: '<64 hex>', env: 'production'|'sandbox', bundle }
                                          Android: { platform: 'android', token: '<FCM token>', bundle }
                                          (asks the person first; rejects with a message to show if they say no)
     HTGNative.pushStatus()            -> 'granted' | 'denied' | 'default'
     HTGNative.share({ title, text, url }) -> { shared: true|false }
     HTGNative.openExternal(url)       -> true   (other sites in a Safari sheet; giving in Safari)
     HTGNative.openSettings()          -> true   (the app's page in Settings, to turn notifications back on)
     HTGNative.app()                   -> { platform, vision, multipleWindows, openSideWindows, version, build }
     HTGNative.setOpenSideWindows(on)  -> on     (Apple Vision Pro: open the Interactive Bible and Today beside the Bible)
     HTGNative.openWindow(url)         -> true | false (a page of the site in a new window; false on iPhone)
   The app's own player, which goes on while pages change (each call resolves to the state below):
     HTGNative.audio.play({ items: [{ url, title, subtitle, artwork, startAt, data, meta }], index, rate, session, muted })
     HTGNative.audio.append({ items })   more after what is queued (the next chapters, for Keep listening): the app goes
                                          on to them by itself, with the page asleep and the phone locked
       meta: the page's own object about an item (Listen: { b, c, tr, reader, tm }), given back as item.meta
     HTGNative.audio.adopt(session)      this page takes over what is already playing
     HTGNative.audio.pause() / resume() / stop() / next() / previous()
     HTGNative.audio.seek(seconds) / setRate(r) / setMuted(on) / state()
     HTGNative.audio.element(meta)       an <audio>-like player that the app plays (see below); .on(fn) for the state
       state: { event, state: 'idle'|'loading'|'playing'|'paused'|'ended'|'error', index, count, time, duration, rate,
                muted, session, item: { url, title, subtitle, artwork, data, meta }, items: [...] }
     The same state comes as a 'htgnativeaudio' event on window (event.detail), about 4 times a second while it plays
     and on every change, on every page of the site in every window.
   The bridge also tells the app whether the page under the status bar is light or dark ({ cmd: 'statusBar' }).
   The page also gets window.SpeechRecognition from the app, for the voice commands (assets/voice.js): Android's own
   speech recognizer (the WebView has none), and on iOS Apple's (SFSpeechRecognizer, ios-bible/App/Speech.swift: the
   WKWebView's own webkitSpeechRecognition does nothing in an app).
   On load the page gets a 'htgnative' event on window, and window.HTGNative.platform === 'ios' (or 'android'). */
(function () {
  'use strict';
  if (window.HTGNative) return;
  var wk = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.htg;
  // Android: the app gives HTGAndroid to its own pages only (and, in a test build, to the test's server)
  var AN = !wk && window.HTGAndroid && typeof window.HTGAndroid.postMessage === 'function' ? window.HTGAndroid : null;
  if (wk && (!/(^|\.)heartturnglobal\.org$/i.test(location.hostname) || location.protocol !== 'https:')) return;
  if (!wk && !AN) return;
  var PLATFORM = wk ? 'ios' : 'android';
  // Android's messages: each call waits for its answer by number; events come as { event, detail }
  function androidPort(A) {
    var seq = 0,
      wait = {};
    A.onmessage = function (e) {
      var d;
      try {
        d = JSON.parse(e.data);
      } catch (x) {
        return;
      }
      if (!d) return;
      if (d.event) {
        try {
          window.dispatchEvent(new CustomEvent(String(d.event), { detail: d.detail }));
        } catch (x) {
          /* an old engine: the calls still answer */
        }
        return;
      }
      var w = wait[d.id];
      if (!w) return;
      delete wait[d.id];
      if (d.error) w[1](new Error(String(d.error)));
      else w[0](d.result);
    };
    return {
      postMessage: function (m) {
        return new Promise(function (ok, no) {
          var id = ++seq;
          wait[id] = [ok, no];
          A.postMessage(JSON.stringify({ id: id, m: m }));
        });
      },
    };
  }
  var h = wk || androidPort(AN);
  function str(v) {
    return v == null ? null : String(v).slice(0, 4000);
  }
  function call(cmd, args) {
    var m = { cmd: cmd };
    if (args) for (var k in args) if (Object.prototype.hasOwnProperty.call(args, k)) m[k] = str(args[k]);
    try {
      return Promise.resolve(h.postMessage(m));
    } catch (e) {
      return Promise.reject(e);
    }
  }
  // the player's calls carry JSON (a queue can be long; everything else is cut to 4000 letters)
  function audio(op, o) {
    var m = { cmd: 'audio', op: op };
    try {
      if (o !== undefined) m.json = JSON.stringify(o);
      return Promise.resolve(h.postMessage(m));
    } catch (e) {
      return Promise.reject(e);
    }
  }
  function num(v) {
    v = +v;
    return isFinite(v) ? v : 0;
  }
  // ---------- an <audio>-like player that the app plays: HTGNative.audio.element(meta) ----------
  // For the site's players (the Bible's Listen, assets/now-playing.js on every other page): the same src, play(),
  // pause(), currentTime, duration, paused, ended, readyState, playbackRate, muted, and events (timeupdate, play,
  // playing, pause, ended, error, ratechange, loadedmetadata) as an <audio> element, but the app plays it, so it goes
  // on while pages change. Given a recording the app is already playing (the same address), it takes it over (adopt)
  // instead of starting again, from where the app is (a second asked for before then is not used).
  // meta: { title, subtitle, artwork, data, meta } or a function giving it, read when it starts (the Lock Screen's words).
  var last = null,
    els = [];
  // skip: a player starting now, which takes the state over in _begin (not as the end of what it played before)
  function hear(d, skip) {
    if (!d || typeof d !== 'object') return d;
    last = d;
    els.slice().forEach(function (el) {
      if (el === skip) return;
      try {
        el._hear(d);
      } catch (e) {
        /* one player's mistake is not the others' */
      }
    });
    return d;
  }
  window.addEventListener('htgnativeaudio', function (e) {
    hear(e && e.detail);
  });
  function abs(u) {
    try {
      return new URL(String(u || ''), location.href).href;
    } catch (e) {
      return '';
    }
  }
  function El(meta) {
    this.meta = meta;
    this.session = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    this.preload = 'auto';
    this.duration = NaN;
    this._src = '';
    this._rate = 1;
    this._muted = false;
    this._ls = {};
    this._reset();
    els.push(this);
  }
  El.prototype = {
    constructor: El,
    _reset: function () {
      this.paused = true;
      this.ended = false;
      this._t = 0;
      this._at = 0;
      this._playing = false;
      this._started = false; // handed to the app
      this._own = false; // the app has said this is what it plays
      this._adopted = false;
      this._startAt = 0;
      this._index = 0;
      this._meta = false;
    },
    get src() {
      return this._src;
    },
    set src(v) {
      v = v == null ? '' : String(v);
      if (v === this._src) return;
      // a new recording, as with <audio>: nothing playing until play()
      this._src = v;
      this._reset();
      this.duration = NaN;
    },
    get readyState() {
      return this._meta ? 4 : 0;
    },
    get currentTime() {
      if (!this._started) return this._startAt;
      var t = this._t + (this._playing ? ((Date.now() - this._at) / 1000) * this._rate : 0);
      return this.duration > 0 ? Math.min(t, this.duration) : t;
    },
    set currentTime(v) {
      v = Math.max(0, +v || 0);
      if (!this._started) {
        this._startAt = v;
        return;
      }
      this._t = v;
      this._at = Date.now();
      this.ended = false;
      audio('seek', { time: v }).catch(function () {});
      this._fire('timeupdate');
    },
    get playbackRate() {
      return this._rate;
    },
    set playbackRate(r) {
      r = +r || 1;
      if (r === this._rate) return;
      this._t = this.currentTime;
      this._at = Date.now();
      this._rate = r;
      if (this._started) audio('rate', { rate: r }).catch(function () {});
      this._fire('ratechange');
    },
    get muted() {
      return this._muted;
    },
    set muted(on) {
      this._muted = !!on;
      if (this._started) audio('mute', { muted: this._muted }).catch(function () {});
    },
    setAttribute: function () {},
    removeAttribute: function () {},
    load: function () {},
    addEventListener: function (k, f, o) {
      (this._ls[k] = this._ls[k] || []).push({ f: f, once: !!(o && o.once) });
    },
    removeEventListener: function (k, f) {
      this._ls[k] = (this._ls[k] || []).filter(function (x) {
        return x.f !== f;
      });
    },
    _fire: function (k) {
      var self = this,
        ev = { type: k, target: this, currentTarget: this },
        list = this._ls[k] || [];
      this._ls[k] = list.filter(function (x) {
        return !x.once;
      });
      list.forEach(function (x) {
        try {
          x.f.call(self, ev);
        } catch (e) {
          setTimeout(function () {
            throw e;
          });
        }
      });
    },
    play: function () {
      var self = this,
        url = /^https:/i.test(this._src) ? abs(this._src) : '';
      // a silent clip that readies a page's own player (assets/voice.js), or nothing: not for the app
      if (!url) return Promise.resolve();
      this.ended = false;
      // another page or window took the player meanwhile: this recording again, from where it was
      if (this._started && last && last.session !== this.session) {
        var was = this._t;
        this._reset();
        this._startAt = was;
      }
      var go;
      if (this._started) {
        go = audio('resume');
      } else {
        this._started = true;
        // what the app plays now (a page that has just opened has not heard yet), then take it over or start
        go = audio('state').then(function (now) {
          hear(now, self);
          return self._begin(url, now);
        });
      }
      this.paused = false;
      return go.then(
        function (d) {
          hear(d);
        },
        function (e) {
          self.paused = true;
          self._fire('error');
          throw e;
        }
      );
    },
    _begin: function (url, now) {
      var self = this,
        m = typeof this.meta === 'function' ? this.meta() : this.meta,
        at = this._startAt;
      m = m || {};
      this._t = at;
      this._at = Date.now();
      if (now && now.item && now.item.url === url && /^(playing|loading|paused)$/.test(now.state)) {
        // already playing (another page, or the next chapter of a queue): take it over where the app is
        this._index = +now.index || 0;
        this._adopted = true;
        this._t = +now.time || 0;
        // known already, and no 'loadedmetadata': a page's own "seek to where it was" would jump back
        this._meta = true;
        if (now.duration > 0) this.duration = +now.duration;
        return audio('adopt', { session: this.session }).then(function (d) {
          if (d && d.rate !== self._rate) audio('rate', { rate: self._rate });
          return d && d.state === 'paused' && !self.paused ? audio('resume') : d;
        });
      }
      return audio('play', {
        items: [
          {
            url: url,
            title: m.title || document.title || '',
            subtitle: m.subtitle || '',
            artwork: m.artwork ? abs(m.artwork) : '',
            startAt: at,
            data: m.data != null ? m.data : null,
            meta: m.meta && typeof m.meta === 'object' ? m.meta : null,
          },
        ],
        index: 0,
        rate: this._rate,
        session: this.session,
        muted: this._muted,
      });
    },
    pause: function () {
      if (this.paused || this.ended) return;
      this._t = this.currentTime;
      this._at = Date.now();
      this.paused = true;
      this._playing = false;
      // only what this page plays (another page or window may have taken the player)
      if (this._started && (!last || last.session === this.session)) audio('pause').catch(function () {});
      this._fire('pause');
    },
    // the app's state: time, play and pause from the Lock Screen, the end, another page taking over
    _hear: function (d) {
      if (!this._started || this.ended) return;
      if (d.session !== this.session) {
        if (this._own) {
          // another page or window plays now: this one is paused
          this._own = false;
          if (!this.paused) {
            this._t = this.currentTime;
            this.paused = true;
            this._playing = false;
            this._fire('pause');
          }
        }
        return;
      }
      this._own = true;
      if (d.index !== this._index || d.state === 'ended') {
        // this recording is done (a queue goes on to the next one by itself)
        this.ended = true;
        this.paused = true;
        this._playing = false;
        this._fire('ended');
        return;
      }
      var wasPaused = this.paused;
      this._t = +d.time || 0;
      this._at = Date.now();
      if (d.duration > 0) {
        this.duration = +d.duration;
        if (!this._meta) {
          this._meta = true;
          this._fire('loadedmetadata');
        }
      }
      if (d.rate > 0) this._rate = +d.rate;
      if (d.state === 'error') {
        this.paused = true;
        this._playing = false;
        this._fire('error');
        return;
      }
      var wasPlaying = this._playing;
      this._playing = d.state === 'playing';
      this.paused = !(d.state === 'playing' || d.state === 'loading');
      if (wasPaused !== this.paused) this._fire(this.paused ? 'pause' : 'play');
      if (this._playing && !wasPlaying) this._fire('playing');
      this._fire('timeupdate');
    },
  };

  var player = Object.freeze({
    play: function (o) {
      return audio('play', o || {});
    },
    append: function (o) {
      return audio('append', o || {});
    },
    adopt: function (session) {
      return audio('adopt', { session: String(session || '') });
    },
    pause: function () {
      return audio('pause');
    },
    resume: function () {
      return audio('resume');
    },
    stop: function () {
      return audio('stop');
    },
    next: function () {
      return audio('next');
    },
    previous: function () {
      return audio('previous');
    },
    seek: function (t) {
      return audio('seek', { time: num(t) });
    },
    setRate: function (r) {
      return audio('rate', { rate: num(r) || 1 });
    },
    setMuted: function (on) {
      return audio('mute', { muted: !!on });
    },
    state: function () {
      return audio('state').then(hear);
    },
    // an <audio>-like player that the app plays (above)
    element: function (meta) {
      return new El(meta);
    },
    // fn(state) on every change, and about 4 times a second while playing; returns a function that stops it
    on: function (fn) {
      var h = function (e) {
        fn(e && e.detail);
      };
      window.addEventListener('htgnativeaudio', h);
      return function () {
        window.removeEventListener('htgnativeaudio', h);
      };
    },
  });
  var api = Object.freeze({
    platform: PLATFORM,
    version: '1.0',
    registerPush: function () {
      return call('registerPush');
    },
    pushStatus: function () {
      return call('pushStatus');
    },
    share: function (o) {
      o = o || {};
      return call('share', { title: o.title, text: o.text, url: o.url });
    },
    openExternal: function (url) {
      return call('openExternal', { url: url });
    },
    openSettings: function () {
      return call('openSettings');
    },
    app: function () {
      return call('app');
    },
    setOpenSideWindows: function (on) {
      return call('setting', { name: 'openSideWindows', value: on ? 'true' : 'false' });
    },
    openWindow: function (url) {
      return call('openWindow', { url: url });
    },
    audio: player,
  });
  Object.defineProperty(window, 'HTGNative', { value: api, enumerable: false, configurable: false, writable: false });

  if (PLATFORM === 'android') {
    // the app sends the player's events and the speech recognizer's to this page from now on
    call('hello').catch(function () {});
    // the WebView has no navigator.share: Android's share sheet for every page's Share buttons (kids' lessons too)
    if (!navigator.share)
      try {
        Object.defineProperty(navigator, 'share', {
          configurable: true,
          value: function (o) {
            return api.share(o || {}).then(function (r) {
              if (r && r.shared === false) {
                var e = new Error('Share closed');
                e.name = 'AbortError';
                throw e;
              }
            });
          },
        });
      } catch (e) {
        /* the page's own copy-the-link is still there */
      }
  }

  /* window.SpeechRecognition, done by the app's own speech recognizer: Android's (Speech.java; the WebView has none that
     works) and, since 9 Dec 2026, Apple's (Speech.swift; WKWebView's webkitSpeechRecognition does nothing in an
     app). The same shape as the browser's, as far as assets/voice.js uses it: lang, interimResults, start(), stop(),
     abort(), and onstart, onaudiostart, onspeechstart, onresult (e.results[i][0].transcript, e.results[i].isFinal),
     onerror (e.error: 'not-allowed', 'no-speech', 'network', 'aborted', 'audio-capture', 'language-not-supported'),
     onend. The app asks for the microphone (and on iOS speech recognition) the first time; a no rejects the start,
     which comes as onerror 'not-allowed', then onend. Events come as 'htgspeech' { id, type, text, final, error }. */
  nativeSpeech();
  function nativeSpeech() {
    var recs = {},
      n = 0;
    function Rec() {
      this.lang = document.documentElement.lang || 'en-US';
      this.interimResults = false;
      this.continuous = false;
      this.maxAlternatives = 1;
      this._id = '';
      this._ls = {};
    }
    Rec.prototype = {
      constructor: Rec,
      addEventListener: function (k, f) {
        (this._ls[k] = this._ls[k] || []).push(f);
      },
      removeEventListener: function (k, f) {
        this._ls[k] = (this._ls[k] || []).filter(function (x) {
          return x !== f;
        });
      },
      _ev: function (k, extra) {
        var self = this,
          ev = { type: k, target: this };
        if (extra) for (var x in extra) ev[x] = extra[x];
        var fns = (this._ls[k] || []).slice();
        if (typeof this['on' + k] === 'function') fns.unshift(this['on' + k]);
        fns.forEach(function (f) {
          try {
            f.call(self, ev);
          } catch (e) {
            setTimeout(function () {
              throw e;
            });
          }
        });
      },
      start: function () {
        var self = this;
        if (this._id) return;
        this._id = 'r' + ++n;
        recs[this._id] = this;
        call('speech', {
          op: 'start',
          id: this._id,
          lang: this.lang,
          interim: this.interimResults ? '1' : '',
        }).catch(function (e) {
          self._got({ type: 'error', error: 'not-allowed', message: (e && e.message) || '' });
          self._got({ type: 'end' });
        });
      },
      stop: function () {
        if (this._id) call('speech', { op: 'stop', id: this._id }).catch(function () {});
      },
      abort: function () {
        if (this._id) call('speech', { op: 'abort', id: this._id }).catch(function () {});
      },
      _got: function (d) {
        if (d.type === 'result') {
          var r = [{ transcript: String(d.text || ''), confidence: +d.confidence || 0.9 }];
          r.isFinal = !!d.final;
          this._ev('result', { results: [r], resultIndex: 0 });
        } else if (d.type === 'error') this._ev('error', { error: d.error || 'aborted', message: d.message || '' });
        else this._ev(d.type);
        if (d.type === 'end') {
          delete recs[this._id];
          this._id = '';
        }
      },
    };
    window.addEventListener('htgspeech', function (e) {
      var d = e && e.detail,
        r = d && recs[d.id];
      if (r && !(d.type === 'end' && !r._id)) r._got(d);
    });
    try {
      Object.defineProperty(window, 'SpeechRecognition', { value: Rec, configurable: true, writable: true });
      Object.defineProperty(window, 'webkitSpeechRecognition', { value: Rec, configurable: true, writable: true });
    } catch (e) {
      window.SpeechRecognition = Rec;
    }
  }

  // The status bar over the page: dark text on a light top, light text on a dark one. The page's theme-color is the
  // brand blue and <html> is dark under a white page, so the app asks what is actually under the clock.
  function rgb(c) {
    var m = /rgba?\(([^)]+)\)/.exec(c || '');
    if (!m) return null;
    var p = m[1]
      .split(/[\s,/]+/)
      .filter(Boolean)
      .map(parseFloat);
    if (p.length < 3 || (p.length > 3 && !(p[3] > 0.2))) return null;
    return p;
  }
  function topStyle() {
    var el = document.elementFromPoint && document.elementFromPoint(Math.round((window.innerWidth || 0) / 2), 4);
    for (; el && el.nodeType === 1; el = el.parentElement) {
      var p = rgb(getComputedStyle(el).backgroundColor);
      if (p) return (0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]) / 255 > 0.6 ? 'dark' : 'light';
    }
    return '';
  }
  var sentStyle = '',
    queued = false;
  function sendStyle() {
    queued = false;
    var s = '';
    try {
      s = topStyle();
    } catch (e) {
      s = '';
    }
    if (s && s !== sentStyle) {
      sentStyle = s;
      call('statusBar', { style: s }).catch(function () {});
    }
  }
  function later() {
    if (queued) return;
    queued = true;
    setTimeout(sendStyle, 200);
  }
  document.addEventListener('DOMContentLoaded', later);
  window.addEventListener('load', later);
  window.addEventListener('pageshow', later);
  window.addEventListener('scroll', later, { passive: true });
  try {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', later);
  } catch (e) {
    /* no matchMedia: the other signals still update it */
  }
  try {
    new MutationObserver(later).observe(document.documentElement, {
      attributes: true,
      subtree: true,
      attributeFilter: ['class', 'style', 'data-theme'],
    });
  } catch (e) {
    /* no MutationObserver: load and scroll still update it */
  }
  try {
    window.dispatchEvent(new Event('htgnative'));
  } catch (e) {
    /* very old engines: the page can check window.HTGNative */
  }
})();
