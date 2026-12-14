import { createClient } from "@/lib/supabase/server";

type PushSubscriptionInput = {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
};

function isAllowedPushEndpoint(endpoint: string): boolean {
  try {
    const url = new URL(endpoint);
    const host = url.hostname.toLowerCase();
    const allowedHost =
      host === "fcm.googleapis.com" ||
      host === "updates.push.services.mozilla.com" ||
      host === "web.push.apple.com" ||
      host === "notify.windows.com" ||
      host.endsWith(".notify.windows.com");
    return url.protocol === "https:" && !url.port && allowedHost;
  } catch {
    return false;
  }
}

function parseSubscription(value: unknown): PushSubscriptionInput | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const keys = record.keys;
  if (!keys || typeof keys !== "object") return null;
  const keyRecord = keys as Record<string, unknown>;

  if (
    typeof record.endpoint !== "string" ||
    record.endpoint.length > 2048 ||
    !isAllowedPushEndpoint(record.endpoint) ||
    typeof keyRecord.p256dh !== "string" ||
    !keyRecord.p256dh ||
    typeof keyRecord.auth !== "string" ||
    !keyRecord.auth
  ) {
    return null;
  }

  return {
    endpoint: record.endpoint,
    keys: { p256dh: keyRecord.p256dh, auth: keyRecord.auth },
  };
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Not authenticated." }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const subscription = parseSubscription(body);
  if (!subscription) {
    return Response.json({ error: "Invalid push subscription." }, { status: 400 });
  }

  const { error } = await supabase.from("push_subscriptions").upsert(
    {
      user_id: user.id,
      endpoint: subscription.endpoint,
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,endpoint" }
  );
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ success: true });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Not authenticated." }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const endpoint =
    body && typeof body === "object"
      ? (body as Record<string, unknown>).endpoint
      : null;
  if (typeof endpoint !== "string" || !isAllowedPushEndpoint(endpoint)) {
    return Response.json({ error: "Invalid push endpoint." }, { status: 400 });
  }

  const { error } = await supabase
    .from("push_subscriptions")
    .delete()
    .eq("user_id", user.id)
    .eq("endpoint", endpoint);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ success: true });
}
