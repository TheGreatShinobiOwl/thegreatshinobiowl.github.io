// The public pages' service worker: the network first, the kept page when there is none or it hangs (WAIT_MS; the page then shows
// its offline screen instead of the browser's error page). BLOC_SW: the folder it serves.
var WAIT_MS = 3000, KEEP = 'bloc-' + BLOC_SW, FILES = [BLOC_SW, '/frame/frame.css', '/frame/frame.js', '/fonts/fraunces-latin-600-normal.woff2', '/fonts/ibm-plex-sans-latin-400-normal.woff2', '/fonts/ibm-plex-sans-latin-600-normal.woff2'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(KEEP).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url), nav = e.request.mode === 'navigate';
  if (e.request.method !== 'GET' || u.origin !== location.origin || !(nav || FILES.indexOf(u.pathname) >= 0)) return;
  var key = nav ? BLOC_SW : u.pathname;
  var kept = caches.match(key), net = fetch(e.request).then(function (r) {
    if (r.ok) { var c = r.clone(); caches.open(KEEP).then(function (k) { return k.put(key, c); }); }
    return r;
  });
  e.waitUntil(net.catch(function () {}));
  e.respondWith(kept.then(function (k) {
    if (!k) return net;
    return Promise.race([net.catch(function () { return k; }), new Promise(function (ok) { setTimeout(function () { ok(k); }, WAIT_MS); })]);
  }));
});
