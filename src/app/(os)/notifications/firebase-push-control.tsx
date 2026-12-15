"use client";

import { useEffect, useRef, useState } from "react";
import type { PluginListenerHandle } from "@capacitor/core";
import { FirebaseMessaging } from "@capacitor-firebase/messaging";
import { Button } from "@/components/ui/button";

type PushState =
  | "checking"
  | "disabled"
  | "enabled"
  | "denied"
  | "unsupported";

const enabledStorageKey = "story-os-android-push-enabled";

async function responseError(response: Response): Promise<string> {
  const result: unknown = await response.json().catch(() => null);
  if (
    result &&
    typeof result === "object" &&
    "error" in result &&
    typeof result.error === "string"
  ) {
    return result.error;
  }
  return "Could not update Android notification settings.";
}

async function updateInstallation(
  method: "POST" | "DELETE",
  installationId: string
) {
  const response = await fetch("/api/fcm-installations", {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ installationId }),
  });
  if (!response.ok) throw new Error(await responseError(response));
}

export function FirebasePushControl() {
  const [state, setState] = useState<PushState>("checking");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const installationIdRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    let registeredListener: PluginListenerHandle | undefined;

    async function syncInstallation(installationId: string) {
      try {
        const previousId = installationIdRef.current;
        if (previousId && previousId !== installationId) {
          await updateInstallation("DELETE", previousId);
        }
        await updateInstallation("POST", installationId);
        installationIdRef.current = installationId;
        window.localStorage.setItem(enabledStorageKey, "true");
        if (active) {
          setState("enabled");
          setError(null);
        }
      } catch (reason) {
        if (active) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Could not register this device for notifications."
          );
          setState("disabled");
        }
      }
    }

    async function initialize() {
      try {
        const availability = await FirebaseMessaging.isAvailable();
        if (!availability.isAvailable) {
          if (active) setState("unsupported");
          return;
        }

        registeredListener = await FirebaseMessaging.addListener(
          "registered",
          ({ installationId }) => void syncInstallation(installationId)
        );
        const permission = await FirebaseMessaging.checkPermissions();

        if (!active) return;
        if (permission.receive === "denied") {
          setState("denied");
          return;
        }

        if (
          permission.receive === "granted" &&
          window.localStorage.getItem(enabledStorageKey) === "true"
        ) {
          await FirebaseMessaging.register();
          return;
        }
        setState("disabled");
      } catch (reason) {
        if (!active) return;
        setError(
          reason instanceof Error
            ? reason.message
            : "Could not check Android notification status."
        );
        setState("disabled");
      }
    }

    void initialize();
    return () => {
      active = false;
      void registeredListener?.remove();
    };
  }, []);

  async function enable() {
    setBusy(true);
    setError(null);
    try {
      const permission = await FirebaseMessaging.requestPermissions();
      if (permission.receive !== "granted") {
        setState(permission.receive === "denied" ? "denied" : "disabled");
        return;
      }
      setState("checking");
      await FirebaseMessaging.register();
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Could not register this device for notifications."
      );
      setState("disabled");
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setError(null);
    try {
      const installationId = installationIdRef.current;
      if (installationId) {
        await updateInstallation("DELETE", installationId);
      }
      await FirebaseMessaging.unregister();
      window.localStorage.removeItem(enabledStorageKey);
      installationIdRef.current = null;
      setState("disabled");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Could not disable Android notifications."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3 rounded-lg border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">Android notifications</h2>
          <p className="mt-1 max-w-xl text-xs text-muted-foreground">
            Get Story OS alerts on this Android device, even when the app is closed.
          </p>
        </div>
        {state === "enabled" ? (
          <Button variant="outline" size="sm" onClick={() => void disable()} disabled={busy}>
            {busy ? "Updating…" : "Turn off"}
          </Button>
        ) : state === "disabled" ? (
          <Button size="sm" onClick={() => void enable()} disabled={busy}>
            {busy ? "Enabling…" : "Enable on this device"}
          </Button>
        ) : state === "checking" ? (
          <Button size="sm" disabled>Checking…</Button>
        ) : null}
      </div>
      {state === "denied" && (
        <p className="text-xs text-muted-foreground">
          Notifications are blocked for Story OS. Allow them in Android app settings to enable push.
        </p>
      )}
      {state === "unsupported" && (
        <p className="text-xs text-muted-foreground">
          Firebase push is unavailable. Check Google Play services on this device.
        </p>
      )}
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </section>
  );
}
