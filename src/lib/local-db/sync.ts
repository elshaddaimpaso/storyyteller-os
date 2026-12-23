import { createClient } from "@/lib/supabase/client";
import { db } from "./db";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getSyncRecordKey,
  getSyncRecordTimestamp,
  getSyncTableConfig,
  toServerSyncPayload,
} from "./sync-schema";

let isSyncing = false;

function getSyncErrorDetails(error: unknown) {
  const record =
    typeof error === "object" && error !== null
      ? (error as Record<string, unknown>)
      : null;
  const message =
    error instanceof Error
      ? error.message
      : typeof record?.message === "string"
        ? record.message
        : String(error);

  return {
    name:
      error instanceof Error
        ? error.name
        : typeof record?.name === "string"
          ? record.name
          : undefined,
    message,
    code: typeof record?.code === "string" ? record.code : undefined,
    details: typeof record?.details === "string" ? record.details : undefined,
    hint: typeof record?.hint === "string" ? record.hint : undefined,
    status: typeof record?.status === "number" ? record.status : undefined,
  };
}

export async function syncNow(userId: string) {
  if (typeof navigator !== "undefined" && !navigator.onLine) return;
  if (isSyncing) return;
  
  isSyncing = true;
  try {
    const supabase = createClient();
    await repairGeneratedNoteColumnQueueItems();
    await processQueue(supabase);
    
    const tablesToSync = [
      "tasks", "notes", "finance_categories", "transactions", "budgets", "savings_goals",
      "daily_reviews", "habits", "habit_logs", "commitments",
      "scripture_bookmarks", "prayers", "spiritual_reflections",
      "contacts", "follow_ups", "meetings",
      "projects", "project_milestones",
      "courses", "modules", "topics", "lectures", "assessments",
      "study_sessions", "study_goals", "calendar_events", "tags", "sources",
      "note_tags", "notifications", "flashcards"
    ];

    await Promise.all(
      tablesToSync.map(async (table) => {
        try {
          await pullTable(supabase, table, userId);
        } catch (error) {
          console.error(`Incremental sync failed for ${table}:`, error);
        }
      })
    );
  } catch (err) {
    console.error("Background sync failed:", err);
  } finally {
    isSyncing = false;
  }
}

async function repairGeneratedNoteColumnQueueItems() {
  await db.transaction("rw", db.sync_queue, async () => {
    const noteOperations = await db.sync_queue
      .where("table")
      .equals("notes")
      .toArray();

    for (const operation of noteOperations) {
      if (!operation.id || !("content_tsv" in operation.payload)) continue;

      const payload = { ...operation.payload };
      delete payload.content_tsv;
      const retryState =
        operation.status === "failed"
          ? {
              status: "pending" as const,
              attempts: 0,
              last_error: null,
              next_attempt_at: null,
            }
          : {};
      await db.sync_queue.update(operation.id, { payload, ...retryState });
    }
  });
}

async function processQueue(supabase: SupabaseClient) {
  const queued = await db.sync_queue.orderBy("timestamp").toArray();
  const ops = queued.filter((op) => op.status !== "failed");
  if (ops.length === 0) return;

  for (const op of ops) {
    if (op.status === "failed") continue;
    if (op.next_attempt_at && op.next_attempt_at > Date.now()) continue;
    try {
      const payloadRecord = op.payload as Record<string, unknown>;
      const serverPayload = toServerSyncPayload(op.table, payloadRecord);
      const payloadKey = getSyncRecordKey(op.table, payloadRecord);
      const payloadId = typeof payloadKey === "string" ? payloadKey : null;

      if (op.type === "CREATE" || op.type === "UPDATE") {
        const { error } = await supabase.from(op.table).upsert(serverPayload);
        if (error) throw error;
        const current = await db.table(op.table).get(payloadKey);
        const uploadedVersion =
          op.uploaded_version ??
          (typeof payloadRecord.updated_at === "string"
            ? payloadRecord.updated_at
            : typeof payloadRecord.created_at === "string"
              ? payloadRecord.created_at
              : null);
        if (
          current &&
          (
            !uploadedVersion ||
            (current.updated_at ?? current.created_at) === uploadedVersion ||
            current._sync_status === "synced"
          )
        ) {
          await db.table(op.table).update(payloadKey, { _sync_status: "synced" });
        }
      } else if (op.type === "DELETE") {
        if (!payloadId) throw new Error(`Delete is not supported for composite-key table ${op.table}.`);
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
          const deleteQuery = supabase
            .from(op.table)
            .update({ deleted_at: new Date().toISOString() })
            .eq("id", payloadId);
          const { error } = await deleteQuery;
          if (error) throw error;
        }
        await db.table(op.table).delete(payloadKey);
      }
      
      if (op.id) await db.sync_queue.delete(op.id);
    } catch (err) {
      const errorDetails = getSyncErrorDetails(err);
      console.error("Sync failed for queued operation", {
        table: op.table,
        operationId: op.id,
        operationType: op.type,
        error: errorDetails,
      });
      const { message, status: statusCode = 0 } = errorDetails;
      const permanent =
        statusCode >= 400 && statusCode < 500 && statusCode !== 408 && statusCode !== 409;
      const attempts = (op.attempts ?? 0) + 1;
      if (permanent) {
        await db.sync_queue.update(op.id!, {
          status: "failed",
          attempts,
          last_error: message,
          next_attempt_at: null,
        });
      } else {
        const delays = [1_000, 5_000, 15_000];
        await db.sync_queue.update(op.id!, {
          status: attempts >= 5 ? "failed" : "retry",
          attempts,
          last_error: message,
          next_attempt_at:
            attempts >= 5 ? null : Date.now() + (delays[Math.min(attempts - 1, 2)] ?? 15_000),
        });
      }
    }
  }
}

async function pullTable(supabase: SupabaseClient, tableName: string, userId: string) {
  const config = getSyncTableConfig(tableName);
  const metadata = await db.sync_metadata.get(tableName);
  const lastPulledAt = metadata?.last_pulled_at;
  const pageSize = 200;
  let from = 0;
  let latestSuccessfulCursor = lastPulledAt ?? new Date(0).toISOString();
  let sawRows = false;

  while (true) {
    let query = supabase
      .from(tableName)
      .select("*")
      .eq("user_id", userId)
      .order(config.cursorColumn, { ascending: true })
      .range(from, from + pageSize - 1);
    if (lastPulledAt) {
      const overlapStart = new Date(Date.parse(lastPulledAt) - 1_000).toISOString();
      query = config.hasDeletedAt
        ? query.or(`${config.cursorColumn}.gte.${overlapStart},deleted_at.gte.${overlapStart}`)
        : query.gte(config.cursorColumn, overlapStart);
    }

    const { data, error } = await query;
    if (error) throw error;
    if (!data?.length) break;
    sawRows = true;

    const records = [];
    for (const row of data) {
      const rowRecord = row as Record<string, unknown>;
      const recordKey = getSyncRecordKey(tableName, rowRecord);
      const existing = await db.table(tableName).get(recordKey);
      if (config.hasDeletedAt && rowRecord.deleted_at) {
        await db.table(tableName).delete(recordKey);
        continue;
      }
      if (existing?._sync_status === "pending" || existing?._sync_status === "deleted") {
        const localVersion = existing.updated_at ?? existing.created_at;
        const remoteVersion = getSyncRecordTimestamp(tableName, rowRecord);
        if (localVersion && remoteVersion && Date.parse(remoteVersion) > Date.parse(localVersion)) {
          await db.conflict_copies.add({
            id: crypto.randomUUID(),
            source_table: tableName,
            source_id: typeof recordKey === "string" ? recordKey : recordKey.join(":"),
            record: existing,
            created_at: new Date().toISOString(),
          });
        }
        continue;
      }
      records.push({ ...row, _sync_status: "synced" });
      const rowTimestamp = getSyncRecordTimestamp(tableName, rowRecord);
      if (rowTimestamp && rowTimestamp > latestSuccessfulCursor) {
        latestSuccessfulCursor = rowTimestamp;
      }
    }
    if (records.length) await db.table(tableName).bulkPut(records);
    if (data.length < pageSize) break;
    from += pageSize;
  }

  if (sawRows) {
    await db.sync_metadata.put({ table: tableName, last_pulled_at: latestSuccessfulCursor });
  }
}

export async function listFailedSyncOperations() {
  return db.sync_queue
    .orderBy("timestamp")
    .filter((operation) => operation.status === "failed")
    .toArray();
}

export async function retryFailedSyncOperation(id: number, userId: string) {
  await db.sync_queue.update(id, {
    status: "pending",
    attempts: 0,
    last_error: null,
    next_attempt_at: null,
  });
  await syncNow(userId);
}

export async function discardFailedSyncOperation(id: number) {
  await db.sync_queue.delete(id);
}