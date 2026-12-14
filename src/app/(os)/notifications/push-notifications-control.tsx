"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

type PushState =
  | "checking"
  | "disabled"
  | "enabled"
  | "denied"
  | "unsupported"
  | "unconfigured";

function decodeVapidKey(value: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const key = new Uint8Array(raw.length);
  for (let index = 0; index < raw.length; index++) {
    key[index] = raw.charCodeAt(index);
  }
  return key;
}

async function readResponseError(response: Response): Promise<string> {
  const result: unknown = await response.json().catch(() => null);
  if (
    result &&
    typeof result === "object" &&
    "error" in result &&
    typeof result.error === "string"
  ) {
    return result.error;
  }
  return "Could not update phone notification settings.";
}

export function PushNotificationsControl() {
  const publicKey = process.env.NEXT_PUBLIC_WEB_PUSH_VAPID_PUBLIC_KEY;
  const [state, setState] = useState<PushState>("checking");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (
      !publicKey ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window) ||
      !("Notification" in window) ||
      Notification.permission === "denied"
    ) {
      return;
    }

    navigator.serviceWorker
      .getRegistration()
      .then((registration) => registration?.pushManager.getSubscription())
      .then((subscription) => setState(subscription ? "enabled" : "disabled"))
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : "Could not check notification status.");
        setState("disabled");
      });
  }, [publicKey]);

  const displayState: PushState =
    !publicKey
      ? "unconfigured"
      : typeof window !== "undefined" &&
          (!("serviceWorker" in navigator) ||
            !("PushManager" in window) ||
            !("Notification" in window))
        ? "unsupported"
        : typeof window !== "undefined" &&
            "Notification" in window &&
            Notification.permission === "denied"
          ? "denied"
          : state;

  async function enable() {
    if (!publicKey) return;
    setBusy(true);
    setError(null);
    try {
      const permission =
        Notification.permission === "granted"
          ? "granted"
          : await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "disabled");
        return;
      }

      const registration = await navigator.serviceWorker.register("/sw.js");
      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: decodeVapidKey(publicKey),
        }));
      const response = await fetch("/api/push-subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription.toJSON()),
      });
      if (!response.ok) throw new Error(await readResponseError(response));
      setState("enabled");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not enable phone notifications.");
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setError(null);
    try {
      const registration = await navigator.serviceWorker.getRegistration();
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription) {
        const response = await fetch("/api/push-subscriptions", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        });
        if (!response.ok) throw new Error(await readResponseError(response));
        await subscription.unsubscribe();
      }
      setState("disabled");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not disable phone notifications.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3 rounded-lg border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">Phone notifications</h2>
          <p className="mt-1 max-w-xl text-xs text-muted-foreground">
            Get Story OS alerts on this device, even when the website is closed.
            Push content is sent through your browser&apos;s push service.
            On iPhone or iPad, add Story OS to your Home Screen first.
          </p>
        </div>
        {displayState === "enabled" ? (
          <Button variant="outline" size="sm" onClick={() => void disable()} disabled={busy}>
            {busy ? "Updating…" : "Turn off"}
          </Button>
        ) : displayState === "disabled" ? (
          <Button size="sm" onClick={() => void enable()} disabled={busy}>
            {busy ? "Enabling…" : "Enable on this device"}
          </Button>
        ) : displayState === "checking" ? (
          <Button size="sm" disabled>Checking…</Button>
        ) : null}
      </div>
      {displayState === "unconfigured" && (
        <p className="text-xs text-muted-foreground">
          Phone notifications are not configured on this deployment yet.
        </p>
      )}
      {displayState === "unsupported" && (
        <p className="text-xs text-muted-foreground">
          This browser does not support push notifications. Try a supported browser over HTTPS.
        </p>
      )}
      {displayState === "denied" && (
        <p className="text-xs text-muted-foreground">
          Notifications are blocked by your browser. Allow them in this site&apos;s settings to enable push.
        </p>
      )}
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </section>
  );
}
