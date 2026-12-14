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
