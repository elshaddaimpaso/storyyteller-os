import {
  sendNotification,
  setVapidDetails,
  WebPushError,
} from "web-push";
import type { SupabaseClient } from "@supabase/supabase-js";

type PushNotification = {
  title: string;
  body: string | null;
  link_path: string | null;
};

type StoredSubscription = {
  endpoint: string;
  p256dh: string;
  auth: string;
};

export function isWebPushConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_WEB_PUSH_VAPID_PUBLIC_KEY &&
      process.env.WEB_PUSH_VAPID_PRIVATE_KEY &&
      process.env.WEB_PUSH_VAPID_SUBJECT
  );
}

export async function sendWebPushNotifications(
  supabase: SupabaseClient,
  userId: string,
  notifications: PushNotification[]
): Promise<void> {
  const publicKey = process.env.NEXT_PUBLIC_WEB_PUSH_VAPID_PUBLIC_KEY;
  const privateKey = process.env.WEB_PUSH_VAPID_PRIVATE_KEY;
  const subject = process.env.WEB_PUSH_VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) {
    throw new Error("Web Push VAPID settings are missing.");
  }

  const { data: subscriptions, error: subscriptionsError } = await supabase
    .from("push_subscriptions")
    .select("endpoint, p256dh, auth")
    .eq("user_id", userId);
  if (subscriptionsError) throw subscriptionsError;
  if (!subscriptions?.length || !notifications.length) return;

  setVapidDetails(subject, publicKey, privateKey);

  const message =
    notifications.length === 1
      ? {
          title: notifications[0].title,
          body: notifications[0].body ?? "Tap to view your notification.",
          linkPath: notifications[0].link_path ?? "/notifications",
        }
      : {
          title: `${notifications.length} new Story OS notifications`,
          body: notifications
            .slice(0, 3)
            .map((notification) => notification.title)
            .join(" · "),
          linkPath: "/notifications",
        };

  for (const subscription of subscriptions as StoredSubscription[]) {
    try {
      await sendNotification(
        {
          endpoint: subscription.endpoint,
          keys: { p256dh: subscription.p256dh, auth: subscription.auth },
        },
        JSON.stringify(message),
        { TTL: 60 * 60 }
      );
    } catch (error) {
      if (error instanceof WebPushError && [404, 410].includes(error.statusCode)) {
        const { error: deleteError } = await supabase
          .from("push_subscriptions")
          .delete()
          .eq("user_id", userId)
          .eq("endpoint", subscription.endpoint);
        if (deleteError) throw deleteError;
        continue;
      }
      throw error;
    }
  }
}
