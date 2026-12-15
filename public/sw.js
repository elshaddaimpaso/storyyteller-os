self.addEventListener("push", (event) => {
  let payload = {};

  if (event.data) {
    try {
      payload = event.data.json();
    } catch {
      payload = { body: event.data.text() };
    }
  }

  const title = payload.title || "Story OS";
  const options = {
    body: payload.body || "You have a new notification.",
    icon: "/icon.png",
    badge: "/icon.png",
    data: { linkPath: payload.linkPath || "/notifications" },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const linkPath = event.notification.data?.linkPath || "/notifications";
  const target = new URL(linkPath, self.location.origin);
  if (target.origin !== self.location.origin) return;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      const client = clients[0];
      if (client) {
        return client.navigate(target.href).then(() => client.focus());
      }
      return self.clients.openWindow(target.href);
    })
  );
});
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open("story-os-shell-v1").then((cache) =>
      cache.addAll(["/", "/offline.html", "/icon-192.png", "/icon-512.png"])
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith("story-os-") && key !== "story-os-shell-v1")
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request).catch(() =>
        caches.match("/offline.html")
      )
    );
    return;
  }

  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname === "/icon.png" ||
    url.pathname === "/icon-192.png" ||
    url.pathname === "/icon-512.png" ||
    url.pathname === "/manifest.webmanifest"
  ) {
    event.respondWith(
      caches.match(event.request).then(
        (cached) =>
          cached ||
          fetch(event.request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open("story-os-shell-v1").then((cache) => cache.put(event.request, copy));
            }
            return response;
          })
      )
    );
  }
});
