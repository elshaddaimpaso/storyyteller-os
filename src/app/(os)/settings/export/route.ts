import { createClient } from "@/lib/supabase/server";

const TABLES = [
  "profiles",
  "tasks",
  "projects",
  "calendar_events",
  "courses",
  "modules",
  "topics",
  "lectures",
  "assessments",
  "notes",
  "tags",
  "note_tags",
  "sources",
  "daily_reviews",
] as const;

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const data: Record<string, unknown[]> = {};
  for (const table of TABLES) {
    const { data: rows, error } = await supabase.from(table).select("*");
    if (error) {
      return new Response(
        JSON.stringify({ error: `Failed on ${table}: ${error.message}` }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }
    data[table] = rows ?? [];
  }

  const payload = {
    exported_at: new Date().toISOString(),
    user_id: user.id,
    user_email: user.email,
    tables: data,
  };

  const filename = `story-os-export-${new Date()
    .toISOString()
    .slice(0, 10)}.json`;

  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}