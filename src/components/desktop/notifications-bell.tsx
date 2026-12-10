"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, X } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getUnreadNotifications,
  markNotificationRead,
  dismissNotification,
  markAllNotificationsRead,
} from "@/lib/queries/notifications";
import type { Notification } from "@/lib/schemas/notifications";
import { Button } from "@/components/ui/button";

export function NotificationsBell({
  initialNotifications,
  initialCount,
}: {
  initialNotifications: Notification[];
  initialCount: number;
}) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);

  const { data } = useQuery({
    queryKey: ["unread-notifications"],
    queryFn: () => getUnreadNotifications(5),
    initialData: { notifications: initialNotifications, count: initialCount },
    refetchInterval: 60_000,
  });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["unread-notifications"] });
    qc.invalidateQueries({ queryKey: ["notifications"] });
  };

  const readMut = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: invalidate,
  });
  const dismissMut = useMutation({
    mutationFn: dismissNotification,
    onSuccess: invalidate,
  });
  const allMut = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => {
      invalidate();
      setOpen(false);
    },
  });

  const notifications = data.notifications;
  const count = data.count;

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="icon"
        aria-label="Notifications"
        onClick={() => setOpen((v) => !v)}
        className="relative"
      >
        <Bell className="size-4" />
        {count > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] font-medium text-destructive-foreground">
            {count > 9 ? "9+" : count}
          </span>
        )}
      </Button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div className="absolute right-0 top-full z-50 mt-1 w-80 rounded-lg border bg-background shadow-lg">
            <div className="flex items-center justify-between border-b p-2">
              <span className="text-xs font-semibold">Notifications</span>
              {count > 0 && (
                <button
                  onClick={() => allMut.mutate()}
                  disabled={allMut.isPending}
                  className="text-[10px] text-muted-foreground hover:text-foreground"
                >
                  Mark all read
                </button>
              )}
            </div>

            {notifications.length === 0 ? (
              <p className="p-4 text-center text-xs text-muted-foreground">
                You&apos;re all caught up.
              </p>
            ) : (
              <ul className="max-h-80 divide-y overflow-y-auto">
                {notifications.map((n) => (
                  <li
                    key={n.id}
                    className="group flex items-start gap-2 p-2 text-xs hover:bg-accent/40"
                  >
                    <Link
                      href={n.link_path ?? "#"}
                      onClick={() => {
                        if (!n.read_at) readMut.mutate(n.id);
                        setOpen(false);
                      }}
                      className="min-w-0 flex-1"
                    >
                      <div className="font-medium">{n.title}</div>
                      {n.body && (
                        <div className="mt-0.5 line-clamp-2 text-muted-foreground">
                          {n.body}
                        </div>
                      )}
                    </Link>
                    <button
                      onClick={() => dismissMut.mutate(n.id)}
                      className="text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
                      aria-label="Dismiss"
                    >
                      <X className="size-3" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="border-t p-2">
              <Link
                href="/notifications"
                onClick={() => setOpen(false)}
                className="block text-center text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
              >
                View all notifications
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}