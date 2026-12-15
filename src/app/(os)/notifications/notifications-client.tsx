"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Capacitor } from "@capacitor/core";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  dismissNotification,
  generateNotificationsForUser,
} from "@/lib/queries/notifications";
import type { Notification } from "@/lib/schemas/notifications";
import { Button } from "@/components/ui/button";
import { PushNotificationsControl } from "./push-notifications-control";
import { FirebasePushControl } from "./firebase-push-control";

const subscribeToPlatform = () => () => {};
const getPlatformSnapshot = () => Capacitor.getPlatform();
const getServerPlatformSnapshot = () => "checking";

export function NotificationsClient({
  initialNotifications,
  initialGenerationError,
}: {
  initialNotifications: Notification[];
  initialGenerationError: string | null;
}) {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<"all" | "unread">("unread");
  const pushPlatform = useSyncExternalStore(
    subscribeToPlatform,
    getPlatformSnapshot,
    getServerPlatformSnapshot
  );

  const { data: notifications = initialNotifications } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => listNotifications(100),
    initialData: initialNotifications,
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["notifications"] });
    qc.invalidateQueries({ queryKey: ["unread-notifications"] });
  };

  const readMut = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: invalidate,
  });
  const allMut = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: invalidate,
  });
  const dismissMut = useMutation({
    mutationFn: dismissNotification,
    onSuccess: invalidate,
  });
  const refreshMut = useMutation({
    mutationFn: generateNotificationsForUser,
    onSuccess: invalidate,
  });

  const filtered =
    filter === "unread"
      ? notifications.filter((n) => !n.read_at)
      : notifications;
  const unreadCount = notifications.filter((n) => !n.read_at).length;

  return (
    <div className="mx-auto max-w-2xl space-y-4 px-6 py-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {unreadCount} unread · {notifications.length} total
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refreshMut.mutate()}
            disabled={refreshMut.isPending}
          >
            {refreshMut.isPending ? "Refreshing…" : "Refresh"}
          </Button>
          {unreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => allMut.mutate()}
              disabled={allMut.isPending}
            >
              Mark all read
            </Button>
          )}
        </div>
      </div>

      {pushPlatform === "android" ? (
        <FirebasePushControl />
      ) : pushPlatform === "web" ? (
        <PushNotificationsControl />
      ) : pushPlatform === "unsupported-native" ? (
        <p className="text-xs text-muted-foreground">
          Push notifications are not configured for this native platform.
        </p>
      ) : null}
      {refreshMut.data?.error && (
        <p role="alert" className="text-sm text-destructive">
          {refreshMut.data.error}
        </p>
      )}
      {initialGenerationError && (
        <p role="alert" className="text-sm text-destructive">
          {initialGenerationError}
        </p>
      )}

      <div className="flex gap-1 text-xs">
        {(["unread", "all"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-md border px-2 py-1 ${
              filter === f
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:bg-accent/50"
            }`}
          >
            {f === "all" ? "All" : "Unread"}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-md border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
          {filter === "unread"
            ? "You're all caught up."
            : "No notifications yet."}
        </p>
      ) : (
        <ul className="divide-y rounded-lg border bg-card">
          {filtered.map((n) => (
            <li
              key={n.id}
              className={`flex items-start gap-3 p-3 ${
                n.read_at ? "" : "bg-accent/20"
              }`}
            >
              <div className="min-w-0 flex-1">
                <Link
                  href={n.link_path ?? "#"}
                  onClick={() => {
                    if (!n.read_at) readMut.mutate(n.id);
                  }}
                  className="block"
                >
                  <div
                    className={`text-sm ${
                      n.read_at ? "" : "font-medium"
                    }`}
                  >
                    {n.title}
                  </div>
                  {n.body && (
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      {n.body}
                    </div>
                  )}
                  <div className="mt-1 text-[10px] text-muted-foreground">
                    {new Date(n.created_at).toLocaleString()}
                  </div>
                </Link>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1 text-xs">
                {!n.read_at && (
                  <button
                    onClick={() => readMut.mutate(n.id)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    Mark read
                  </button>
                )}
                <button
                  onClick={() => dismissMut.mutate(n.id)}
                  className="text-muted-foreground hover:text-destructive"
                >
                  Dismiss
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}