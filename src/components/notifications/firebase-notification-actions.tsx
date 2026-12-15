"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Capacitor } from "@capacitor/core";
import type { PluginListenerHandle } from "@capacitor/core";
import { FirebaseMessaging } from "@capacitor-firebase/messaging";

export function FirebaseNotificationActions() {
  const router = useRouter();

  useEffect(() => {
    if (Capacitor.getPlatform() !== "android") return;

    let active = true;
    let listener: PluginListenerHandle | undefined;

    void FirebaseMessaging.addListener(
      "notificationActionPerformed",
      ({ notification }) => {
        const data = notification.data;
        if (!data || typeof data !== "object" || !("linkPath" in data)) return;
        const linkPath = data.linkPath;
        if (
          typeof linkPath !== "string" ||
          !linkPath.startsWith("/") ||
          linkPath.startsWith("//")
        ) {
          return;
        }
        const target = new URL(linkPath, window.location.origin);
        if (target.origin === window.location.origin) {
          router.push(`${target.pathname}${target.search}${target.hash}`);
        }
      }
    )
      .then((handle) => {
        if (active) listener = handle;
        else void handle.remove();
      })
      .catch((reason: unknown) => {
        console.error("Could not listen for Firebase notification actions:", reason);
      });

    return () => {
      active = false;
      void listener?.remove();
    };
  }, [router]);

  return null;
}
