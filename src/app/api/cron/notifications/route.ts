import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { generateNotificationsForUserWithClient } from "@/lib/queries/notifications";
import { isFcmConfigured } from "@/lib/notifications/fcm";
import { isWebPushConfigured } from "@/lib/notifications/web-push";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!cronSecret || !supabaseUrl || !serviceRoleKey) {
    return Response.json(
      { error: "Scheduled notification service is not configured." },
      { status: 500 }
    );
  }
  if (request.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!isWebPushConfigured() && !isFcmConfigured()) {
    return Response.json(
      { error: "No push notification delivery method is configured." },
      { status: 503 }
    );
  }

  const supabase = createSupabaseClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: profiles, error } = await supabase.from("profiles").select("id");
  if (error) {
    console.error("Could not load notification recipients:", error.message);
    return Response.json(
      { error: "Could not load notification recipients." },
      { status: 500 }
    );
  }

  let failed = 0;
  for (const profile of profiles ?? []) {
    const result = await generateNotificationsForUserWithClient(supabase, profile.id);
    if (result.error) {
      failed++;
      console.error("Scheduled notification generation failed:", result.error);
    }
  }

  return Response.json(
    { processed: profiles?.length ?? 0, failed },
    { status: failed ? 500 : 200 }
  );
}
