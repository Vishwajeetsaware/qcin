// QCIN service worker — bump VERSION to drop old caches on deploy.
const VERSION = "v3";
const STATIC = `qcin-static-${VERSION}`;
const PAGES = `qcin-pages-${VERSION}`;
const OFFLINE_PAGE = "/inspections/new"; // offline inspection capture (syncs via the outbox when back online)
// Never cache: APIs, auth callbacks, payments/billing, customer portal
const BYPASS = [/^\/api\//, /^\/auth\//, /^\/billing/, /^\/portal/, /^\/login/, /^\/signup/];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(STATIC).then((c) => c.addAll(["/icon-192.png", "/icon-512.png", "/logo-64.png"])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("qcin-") && k !== STATIC && k !== PAGES).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin || BYPASS.some((r) => r.test(url.pathname))) return;

  // Immutable build assets and icons: cache-first
  if (url.pathname.startsWith("/_next/static/") || /\.(?:png|svg|webp|woff2?)$/.test(url.pathname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(STATIC).then((c) => c.put(req, copy)); }
      return res;
    })));
    return;
  }

  // Pages: network-first, fall back to the last good copy, then to the offline inspection page
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && !res.redirected) { const copy = res.clone(); caches.open(PAGES).then((c) => c.put(req, copy)); }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match(OFFLINE_PAGE)).then((hit) => hit || new Response(
          "<!doctype html><meta name=viewport content='width=device-width'><title>Offline · QCIN</title><body style='font-family:system-ui;padding:2rem'><h1>You're offline</h1><p>Reconnect to continue. Inspections saved on this device sync automatically.</p>",
          { headers: { "Content-Type": "text/html; charset=utf-8" } },
        ))),
    );
  }
});

// Web Push: show the alert even when QCIN is closed
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { title: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || "QCIN", {
    body: d.body || "", icon: "/icon-192.png", badge: "/icon-192.png", tag: d.tag, data: { url: d.url || "/dashboard" },
  }));
});

// Tap → focus an open QCIN tab (navigating it) or open a new one
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || "/dashboard", location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    const tab = list.find((c) => c.url.startsWith(location.origin));
    return tab ? tab.navigate(url).then((c) => (c || tab).focus()) : self.clients.openWindow(url);
  }));
});
