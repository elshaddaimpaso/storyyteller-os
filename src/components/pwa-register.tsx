"use client";

import { useEffect } from "react";

const DEV_WORKER_CLEANUP_KEY = "story-os-dev-worker-cleaned-v1";

export function PwaRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    async function configureServiceWorker() {
      try {
        if (process.env.NODE_ENV !== "production") {
          if (window.sessionStorage.getItem(DEV_WORKER_CLEANUP_KEY) === "1") {
            return;
          }

          const scriptUrl = new URL("/sw.js", window.location.origin).href;
          const registrations = await navigator.serviceWorker.getRegistrations();
          await Promise.all(
            registrations
              .filter((registration) =>
                [
                  registration.active,
                  registration.waiting,
                  registration.installing,
                ].some((worker) => worker?.scriptURL === scriptUrl)
              )
              .map((registration) => registration.unregister())
          );

          const cacheNames = await caches.keys();
          await Promise.all(
            cacheNames
              .filter((name) => name.startsWith("story-os-shell-"))
              .map((name) => caches.delete(name))
          );
          window.sessionStorage.setItem(DEV_WORKER_CLEANUP_KEY, "1");
          return;
        }

        await navigator.serviceWorker.register("/sw.js", {
          updateViaCache: "none",
        });
      } catch (error) {
        console.error("Could not configure the Story OS service worker:", error);
      }
    }

    void configureServiceWorker();
  }, []);
  return null;
}
