import { createClient } from "@/lib/supabase/client";
import { db } from "./db";
import type { SupabaseClient } from "@supabase/supabase-js";

let isSyncing = false;

export async function syncNow(userId: string) {
  if (typeof navigator !== "undefined" && !navigator.onLine) return;
  if (isSyncing) return; // Prevent overlapping sync loops
  
  isSyncing = true;
  try {
    const supabase = createClient();
    await processQueue(supabase);
    await pullTasks(supabase, userId);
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
      if (op.table === "tasks") {
        // Copy payload and strip local-only field to prevent eslint unused warnings
        const serverPayload = { ...op.payload };
        delete (serverPayload as Record<string, unknown>)._sync_status;

        if (op.type === "CREATE" || op.type === "UPDATE") {
          const { error } = await supabase.from("tasks").upsert(serverPayload);
          if (error) throw error;
          
          await db.tasks.update(op.payload.id, { _sync_status: "synced" });
        } else if (op.type === "DELETE") {
          const { error } = await supabase
            .from("tasks")
            .update({ deleted_at: new Date().toISOString() })
            .eq("id", op.payload.id);
          if (error) throw error;
          
          await db.tasks.delete(op.payload.id);
        }
      }
      
      if (op.id) await db.sync_queue.delete(op.id);
    } catch (err) {
      console.error("Sync failed for op", op, err);
      break; // Stop syncing on error, try again next time
    }
  }
}

async function pullTasks(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .eq("user_id", userId)
    .is("deleted_at", null);

  if (error || !data) return;

  const localTasks = await db.tasks.where("user_id").equals(userId).toArray();
  const localMap = new Map(localTasks.map((t) => [t.id, t]));

  for (const serverTask of data) {
    const local = localMap.get(serverTask.id);
    
    if (!local) {
      // Use 'put' instead of 'add' to avoid ConstraintError if a race condition happens
      await db.tasks.put({ ...serverTask, _sync_status: "synced" });
    } else if (local._sync_status === "synced") {
      // Only overwrite if we don't have pending local changes
      await db.tasks.put({ ...serverTask, _sync_status: "synced" });
    }
  }
}