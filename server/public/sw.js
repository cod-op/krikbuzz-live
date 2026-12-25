const CACHE = "krikbuzz-v1";
const SHELL = ["/", "/app.js", "/manifest.json", "/icon-192.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
// Network first; the cached copy keeps the scorecard readable offline.
self.addEventListener("fetch", (e) => {
  const { pathname, origin } = new URL(e.request.url);
  const cacheable = SHELL.includes(pathname) || ["/api/matches", "/api/matches/demo/leaderboard"].includes(pathname);
  if (e.request.method !== "GET" || origin !== location.origin || !cacheable) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
self.addEventListener("push", (e) => {
  const d = e.data.json();
  e.waitUntil(self.registration.showNotification(d.title, { body: d.body, icon: "/icon-192.png", tag: "wicket", renotify: true }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.openWindow("/"));
});
