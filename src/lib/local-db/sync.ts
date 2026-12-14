import { createClient } from "@/lib/supabase/client";
import { db } from "./db";
import type { SupabaseClient } from "@supabase/supabase-js";

let isSyncing = false;

export async function syncNow(userId: string) {
  if (typeof navigator !== "undefined" && !navigator.onLine) return;
  if (isSyncing) return;
  
  isSyncing = true;
  try {
    const supabase = createClient();
    await processQueue(supabase);
    
    const tablesToSync = [
      "tasks", "notes", "finance_categories", "transactions", "budgets", "savings_goals",
      "daily_reviews", "habits", "habit_logs", "commitments",
      "scripture_bookmarks", "prayers", "spiritual_reflections",
      "contacts", "follow_ups", "meetings",
      "projects", "project_milestones",
      "courses", "modules", "topics", "lectures", "assessments"
    ];

    await Promise.all(tablesToSync.map(t => pullTable(supabase, t, userId)));
  } catch (err) {
    console.error("Background sync failed:", err);
  } finally {
    isSyncing = false;
  }
}

async function processQueue(supabase: SupabaseClient) {
  const ops = await db.sync_queue.orderBy("timestamp").toArray();
  if (ops.length === 0) return;

  for (const op of ops) {
    try {
      const serverPayload = { ...op.payload };
      delete (serverPayload as Record<string, unknown>)._sync_status;
      
      // Cast to string to fix "Argument of type 'unknown'"
      const payloadId = op.payload.id as string;

      if (op.type === "CREATE" || op.type === "UPDATE") {
        const { error } = await supabase.from(op.table).upsert(serverPayload);
        if (error) throw error;
        await db.table(op.table).update(payloadId, { _sync_status: "synced" });
      } else if (op.type === "DELETE") {
        if (op.table === "projects") {
          const { error } = await supabase.rpc("soft_delete_project", {
            p_project_id: payloadId,
          });
          if (error) throw error;
        } else if (op.table === "courses") {
          const { error } = await supabase.rpc("soft_delete_course", {
            p_course_id: payloadId,
          });
          if (error) throw error;
        } else {
          const { error } = await supabase
              .from(op.table)
              .update({ deleted_at: new Date().toISOString() })
              .eq("id", payloadId);
          if (error) throw error;
        }
        await db.table(op.table).delete(payloadId);
      }
      
      if (op.id) await db.sync_queue.delete(op.id);
    } catch (err) {
      console.error(`Sync failed for op ${op.table}`, op, err);
      break; 
    }
  }
}

async function pullTable(supabase: SupabaseClient, tableName: string, userId: string) {
  let query = supabase.from(tableName).select("*").eq("user_id", userId);
  if (tableName !== "habit_logs" && tableName !== "note_tags") {
    query = query.is("deleted_at", null);
  }
  
  const { data, error } = await query;
  if (error || !data) return;

  const local = await db.table(tableName).where("user_id").equals(userId).toArray();
  // Fix typing for localMap
  const localMap = new Map<string, { id: string; _sync_status?: string }>(
    local.map((t: { id: string; _sync_status?: string }) => [t.id, t])
  );

  for (const row of data) {
    const existing = localMap.get(row.id);
    if (!existing || existing._sync_status === "synced") {
      await db.table(tableName).put({ ...row, _sync_status: "synced" });
    }
  }
}