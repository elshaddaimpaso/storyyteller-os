import "server-only";
import { GoogleAuth } from "google-auth-library";
import type { SupabaseClient } from "@supabase/supabase-js";

type PushNotification = {
  title: string;
  body: string | null;
  link_path: string | null;
};

type FirebaseServiceAccount = {
  project_id: string;
  client_email: string;
  private_key: string;
};

type Installation = {
  installation_id: string;
};

const messagingScope = "https://www.googleapis.com/auth/firebase.messaging";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readServiceAccount(): FirebaseServiceAccount {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error("Firebase service-account settings are missing.");

  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON must contain valid JSON.");
  }

  if (
    !isRecord(value) ||
    typeof value.project_id !== "string" ||
    typeof value.client_email !== "string" ||
    typeof value.private_key !== "string"
  ) {
    throw new Error("Firebase service-account JSON is missing required fields.");
  }

  return {
    project_id: value.project_id,
    client_email: value.client_email,
    private_key: value.private_key,
  };
}

export function isFcmConfigured(): boolean {
  return Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
}

function getFcmErrorDetails(value: unknown): {
  message: string | null;
  code: string | null;
} {
  if (!isRecord(value) || !isRecord(value.error)) {
    return { message: null, code: null };
  }

  const error = value.error;
  const details = Array.isArray(error.details) ? error.details : [];
  const fcmDetail = details.find(
    (detail) => isRecord(detail) && typeof detail.errorCode === "string"
  );

  return {
    message: typeof error.message === "string" ? error.message : null,
    code:
      isRecord(fcmDetail) && typeof fcmDetail.errorCode === "string"
        ? fcmDetail.errorCode
        : null,
  };
}

export async function sendFcmNotifications(
  supabase: SupabaseClient,
  userId: string,
  notifications: PushNotification[]
): Promise<void> {
  if (!notifications.length) return;

  const { data: installations, error: installationsError } = await supabase
    .from("fcm_installations")
    .select("installation_id")
    .eq("user_id", userId);
  if (installationsError) throw installationsError;
  if (!installations?.length) return;

  const serviceAccount = readServiceAccount();
  const auth = new GoogleAuth({
    credentials: serviceAccount,
    scopes: [messagingScope],
  });
  const accessToken = await auth.getAccessToken();
  if (!accessToken) throw new Error("Could not authenticate with Firebase.");

  const notification =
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
            .map((item) => item.title)
            .join(" · "),
          linkPath: "/notifications",
        };

  for (const installation of installations as Installation[]) {
    const response = await fetch(
      `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(serviceAccount.project_id)}/messages:send`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: {
            fid: installation.installation_id,
            notification: {
              title: notification.title,
              body: notification.body,
            },
            data: { linkPath: notification.linkPath },
          },
        }),
      }
    );

    if (response.ok) continue;

    const result: unknown = await response.json().catch(() => null);
    const details = getFcmErrorDetails(result);
    if (response.status === 404 && details.code === "UNREGISTERED") {
      const { error: deleteError } = await supabase
        .from("fcm_installations")
        .delete()
        .eq("user_id", userId)
        .eq("installation_id", installation.installation_id);
      if (deleteError) throw deleteError;
      continue;
    }

    throw new Error(
      `Firebase message delivery failed (${response.status}): ${
        details.message ?? "Unknown Firebase error."
      }`
    );
  }
}
