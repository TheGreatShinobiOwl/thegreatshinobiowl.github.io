// The apps' public pages (Bloc's, Kurs's trainer page): the app in a frame, so it installs as an app and may use the phone (shared/ClientFrame, Bridge).
// BLOC (the page's own script): {app: the deployment's address, key: the prefix of what this phone keeps, sw: true; name: the app's name and
// lang: its only language (none: Bloc, the phone's), off: its own offline line}. An app with several icons tells its look (Kurs: the course's
// colour): the page's icon and manifest (look-<look>.webmanifest) follow, and stay for the next start (the page's head reads them).
// ?invite= / ?friend= (a join link: Google's own pages ask for permissions first, so the app opens directly until the frame has
// worked here once), ?tab= (a home-screen shortcut), ?install (the app sends you here to install; look: the icon), the rest goes to the app.
// Where the app can't be framed (Safari, several Google accounts: Google's page refuses) this page stays, so the browser can
// still install it: Open Bloc, and how to install. Opened from the home screen it goes straight on.
(function () {
  var DAY = 864e5, BLOCKED_MS = 3000, GIVE_UP_MS = 30000, PROBE_MS = 8000, RETRY_MS = 5000, HEX = /^#[0-9a-f]{6}$/i;
  var APP = /^https:\/\/([a-z0-9-]+\.)*googleusercontent\.com$/;
  var q = new URLSearchParams(location.search), wantInstall = q.has('install');
  q.delete('install'); q.delete('look');
  var s = q.toString(), url = BLOC.app + (s ? '?' + s : '');
  function get(k) { try { return localStorage.getItem(BLOC.key + k); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(BLOC.key + k, v); } catch (e) {} }
  function $(id) { return document.getElementById(id); }
  function mq(x) { return !!(window.matchMedia && matchMedia(x).matches); }
  var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  function home() { return mq('(display-mode: standalone)') || navigator.standalone === true; } // opened from the home screen
  var L = {
    en: {open: 'Open Bloc', off: 'No signal: Bloc needs a connection to open. Your logs are safe.', again: 'Try again', slow: "Google isn't answering right now.", install: 'Install Bloc', menu: 'To install: <b>⋮ › Install app</b>', ios: 'To install: <b>Share › Add to Home Screen</b>'},
    de: {open: 'Bloc öffnen', off: 'Kein Netz: Bloc braucht zum Öffnen eine Verbindung. Deine Logs sind sicher.', again: 'Nochmal versuchen', slow: 'Google antwortet gerade nicht.', install: 'Bloc installieren', menu: 'Zum Installieren: <b>⋮ › App installieren</b>', ios: 'Zum Installieren: <b>Teilen › Zum Home-Bildschirm</b>'},
    it: {open: 'Apri Bloc', off: 'Nessun segnale: per aprirsi Bloc ha bisogno di una connessione. I tuoi log sono al sicuro.', again: 'Riprova', slow: 'Google non risponde in questo momento.', install: 'Installa Bloc', menu: 'Per installare: <b>⋮ › Installa app</b>', ios: 'Per installare: <b>Condividi › Aggiungi alla schermata Home</b>'}
  }, T = L[BLOC.lang || (navigator.language || 'en').slice(0, 2)] || L.en;
  if (BLOC.name) Object.keys(T).forEach(function (k) { T[k] = T[k].replace(/Bloc/g, BLOC.name); });
  if (BLOC.off) T.off = BLOC.off;
  document.documentElement.lang = T === L.de ? 'de' : T === L.it ? 'it' : 'en';

  // ---- The colours: the app's own page (the system bar) and tab bar (what shows below or behind the frame), kept per light and
  // dark, so the next start has them before the app runs. dress(o): the opening screen in the app's theme (its variables --o-*, frame.css;
  // none yet: ink, and then bar only once the app shows). icon(look): the home-screen icon of an app that has several.
  function scheme() { return mq('(prefers-color-scheme: dark)') ? 'd' : 'l'; }
  function paint(bg, bar, on) {
    if (HEX.test(bar || bg || '')) document.documentElement.style.background = document.body.style.background = HEX.test(bar || '') ? bar : bg;
    if (on && HEX.test(bg || '')) document.querySelector('meta[name="theme-color"]').setAttribute('content', bg);
  }
  function dress(o) {
    var n = 0;
    Object.keys(o && typeof o === 'object' ? o : {}).forEach(function (k) { if (/^[a-z0-9]{1,8}$/.test(k) && HEX.test(o[k])) { document.documentElement.style.setProperty('--o-' + k, o[k]); n++; } });
    return n > 0;
  }
  function kept() { try { return JSON.parse(get('open-' + scheme())); } catch (e) { return null; } }
  function icon(look) {
    var m = document.querySelector('link[rel="manifest"]');
    if (!/^[a-z]{3,12}$/.test(look || '')) return;
    put('look', look);
    if (m.getAttribute('href') === 'look-' + look + '.webmanifest') return;
    prompt = null; tell(); // the browser's install question was for the icon before; it asks anew for this one
    [['manifest', 'look-' + look + '.webmanifest'], ['icon', '/icons/look-' + look + '-192.png'], ['apple-touch-icon', '/icons/look-' + look + '-180.png']].forEach(function (x) {
      var l = document.querySelector('link[rel="' + x[0] + '"]');
      if (l) l.href = x[1];
    });
  }

  // ---- The opening screen: the holds bob while the app loads; offline and unframed they stand still over a line and buttons.
  function screen(line, buttons, how) {
    $('open').hidden = false; $('open').className = 'still';
    $('line').textContent = line || '';
    var f = $('foot');
    f.innerHTML = how ? '<p class="how">' + how + '</p>' : '';
    buttons.forEach(function (b, i) { var e = document.createElement('button'); e.type = 'button'; e.textContent = b[0]; if (i) e.className = 'out'; e.onclick = b[1]; f.appendChild(e); });
  }
  function reload() { location.reload(); }
  // Is Google there? A phone with a weak signal calls itself online, so "the app can't be framed" is only believed after this.
  function google(cb) {
    var done = function (ok) { if (cb) { var f = cb; cb = null; f(ok); } };
    setTimeout(function () { done(false); }, PROBE_MS);
    fetch('https://script.google.com/robots.txt', {mode: 'no-cors', cache: 'no-store', credentials: 'omit'}).then(function () { done(true); }, function () { done(false); });
  }
  function offline() {
    screen(T.off, [[T.again, reload]]);
    addEventListener('online', reload);
    setInterval(function () { google(function (ok) { if (ok) reload(); }); }, RETRY_MS + PROBE_MS);
  }
  function go() { location.replace(url); }
  // The app can't be framed here. ready: the browser's own install question (it can come later than this screen).
  var prompt = null, unframed = false, installed = false;
  function direct(joining) {
    if (joining || home()) { google(function (ok) { if (ok) go(); else offline(); }); return; }
    unframed = true;
    screen('', prompt ? [[T.open, go], [T.install, ask]] : [[T.open, go]], prompt || installed ? '' : ios ? T.ios : T.menu);
  }
  function ask(done) {
    var p = prompt;
    if (!p) { if (typeof done === 'function') done(false, 'none'); return; }
    p.prompt();
    p.userChoice.then(function (r) { prompt = null; installed = r.outcome === 'accepted'; tell(); if (typeof done === 'function') done(r.outcome === 'accepted', r.outcome); if (unframed) direct(); });
  }
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); prompt = e; if (unframed) direct(); tell(); });
  addEventListener('appinstalled', function () { prompt = null; installed = true; tell(); if (unframed) direct(); });

  // ---- The bridge: the app asks this page for what Google's frame blocks (a tap inside the app counts for this page too).
  var wake = null, wantWake = false, inside = null;
  function info() { return {bloc: 'bridge', v: 2, home: home(), install: !!prompt}; }
  function tell() { if (inside) try { inside.src.postMessage(info(), inside.origin); } catch (x) {} }
  function reply(src, origin, id, ok, err) { try { src.postMessage({bloc: 'done', id: id, ok: !!ok, err: err || ''}, origin); } catch (e) {} }
  function lock(cb) {
    if (!navigator.wakeLock) { cb(false, 'none'); return; }
    navigator.wakeLock.request('screen').then(function (l) { wake = l; cb(true); }, function (e) { cb(false, String(e && e.name || e)); });
  }
  document.addEventListener('visibilitychange', function () { if (wantWake && document.visibilityState === 'visible') lock(function () {}); });
  function file(o) {
    var bin = atob(String(o.png).split(',')[1] || ''), u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new File([u], o.name || 'bloc.png', {type: 'image/png'});
  }
  var ACT = {
    wake: function (d, back) {
      wantWake = !!d;
      if (!wantWake) { try { if (wake) wake.release(); } catch (x) {} wake = null; back(true); return; }
      lock(back);
    },
    share: function (d, back) {
      var o = d || {}, data = {title: o.title || '', text: o.text || ''};
      try { if (o.png) { var f = file(o); if (navigator.canShare && navigator.canShare({files: [f]})) data.files = [f]; } } catch (x) {}
      if (!navigator.share) { back(false, 'none'); return; }
      navigator.share(data).then(function () { back(true); }, function (e) { back(false, String(e && e.name || e)); });
    },
    install: function (d, back) { ask(back); },
    reload: function (d, back) { back(true); setTimeout(reload, 0); } // the app's own reload would leave its frame empty
  };

  // ---- Start
  paint(get('bg-' + scheme()), get('bar-' + scheme()), dress(kept()));
  if (BLOC.sw && navigator.serviceWorker) navigator.serviceWorker.register('sw.js').catch(function () {});
  if (navigator.onLine === false) { offline(); return; }
  if ((q.has('invite') || q.has('friend')) && !get('ok')) { direct(true); return; }
  if (wantInstall || Date.now() - (+get('direct') || 0) < DAY) { direct(); return; }
  var f = $('app'), shown = false, t0 = Date.now(), loadedAt = 0, timer;
  addEventListener('message', function (e) {
    if (!APP.test(e.origin) || !e.data) return;
    try { if (e.source.top !== window) return; } catch (x) { return; }
    if (e.data.bloc === 'do') {
      var a = Object.prototype.hasOwnProperty.call(ACT, e.data.what) && ACT[e.data.what], back = function (ok, err) { reply(e.source, e.origin, e.data.id, ok, err); };
      if (a) a(e.data.data, back); else back(false, 'unknown');
      return;
    }
    if (e.data.bloc !== 'here') return;
    inside = {src: e.source, origin: e.origin}; tell();
    paint(e.data.bg, e.data.bar, true);
    icon(e.data.look);
    if (HEX.test(e.data.bg || '')) put('bg-' + scheme(), e.data.bg);
    if (HEX.test(e.data.bar || '')) put('bar-' + scheme(), e.data.bar);
    if (e.data.open && typeof e.data.open === 'object') put('open-' + scheme(), JSON.stringify(e.data.open));
    if (shown) return;
    shown = true; clearInterval(timer); put('ok', '1'); put('refused', '0');
    f.className = 'on'; $('open').hidden = true;
  });
  f.addEventListener('load', function () { loadedAt = Date.now(); });
  function ping(w) {
    try { w.postMessage({bloc: 'ping'}, '*'); } catch (e) {}
    try { for (var i = 0; i < w.length; i++) ping(w[i]); } catch (e) {}
  }
  // The app didn't show. blocked: Google's page refused the frame (twice in a row: remembered for a day); else it took too long.
  function stop(blocked) {
    clearInterval(timer);
    google(function (ok) {
      if (shown) return;
      f.removeAttribute('src');
      if (!ok) { offline(); return; }
      if (!blocked) { screen(T.slow, [[T.again, reload], [T.open, go]]); return; }
      var again = get('refused') === '1'; // one refusal can be a weak signal: only the second in a row is kept for a day
      put('refused', '1');
      if (again) put('direct', String(Date.now()));
      direct();
    });
  }
  timer = setInterval(function () {
    if (shown) return;
    var n = 0;
    try { n = f.contentWindow.length; } catch (e) {}
    ping(f.contentWindow);
    if (navigator.onLine === false) { clearInterval(timer); offline(); return; }
    if (loadedAt && !n && Date.now() - loadedAt > BLOCKED_MS) { stop(true); return; }
    if (Date.now() - t0 > GIVE_UP_MS) stop(false);
  }, 500);
  f.src = url;
})();
