// ExpatPreneurs service worker. Its only job is message alerts: showing a
// notification when a push arrives, and opening the right conversation
// when it is tapped.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "ExpatPreneurs", body: event.data ? event.data.text() : "" };
  }

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      // A page that is open and in front already plays the tone and shows
      // its own pop-up, so the device notification would only repeat it.
      const inFront = windows.some((w) => w.visibilityState === "visible" && w.focused);
      if (inFront) return;

      await self.registration.showNotification(data.title || "ExpatPreneurs", {
        body: data.body || "",
        icon: "/icons/icon-192.png",
        badge: "/icons/badge-96.png",
        tag: data.tag || "message",
        renotify: true,
        silent: false,
        vibrate: [120, 60, 120],
        timestamp: Date.now(),
        data: { url: data.url || "/messages" },
      });
    })()
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/messages", self.location.origin).href;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const w of windows) {
        if (w.url === url) return w.focus();
      }
      const any = windows.find((w) => new URL(w.url).origin === self.location.origin);
      if (any) {
        await any.focus();
        return any.navigate(url);
      }
      return self.clients.openWindow(url);
    })()
  );
});
