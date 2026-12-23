import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "../src/lib/local-db/db";
import {
  getSyncRecordKey,
  getSyncTableConfig,
  toServerSyncPayload,
} from "../src/lib/local-db/sync-schema";
import { nextDueAt } from "../src/lib/local-db/task-repository";

describe("Story OS local database", () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it("preserves a pending offline study session", async () => {
    await db.study_sessions.add({
      id: "session-1",
      user_id: "user-1",
      subject: "Physics",
      topic: "Waves",
      course_id: null,
      topic_id: null,
      session_type: "focus",
      start_time: "2026-12-15T10:00:00.000Z",
      end_time: "2026-12-15T10:25:00.000Z",
      duration_minutes: 25,
      status: "completed",
      notes: null,
      created_at: "2026-12-15T10:25:00.000Z",
      _sync_status: "pending",
    });

    await db.sync_queue.add({
      type: "CREATE",
      table: "study_sessions",
      payload: { id: "session-1" },
      timestamp: Date.now(),
      status: "pending",
      attempts: 0,
    });

    expect(await db.study_sessions.get("session-1")).toMatchObject({
      subject: "Physics",
      _sync_status: "pending",
    });
    expect(await db.sync_queue.count()).toBe(1);
  });

  it("tracks failed operations without deleting the record", async () => {
    await db.tasks.add({
      id: "task-1",
      user_id: "user-1",
      title: "Recoverable task",
      status: "todo",
      priority: "normal",
      due_at: null,
      notes: null,
      created_at: "2026-12-15T10:00:00.000Z",
      updated_at: "2026-12-15T10:00:00.000Z",
      deleted_at: null,
      _sync_status: "pending",
    } as never);
    await db.sync_queue.add({
      type: "UPDATE",
      table: "tasks",
      payload: { id: "task-1" },
      timestamp: Date.now(),
      status: "failed",
      attempts: 5,
      last_error: "Validation failed",
    });

    const failed = await db.sync_queue.filter((op) => op.status === "failed").toArray();
    expect(failed).toHaveLength(1);
    expect(await db.tasks.get("task-1")).toBeTruthy();
  });

  it("calculates daily and weekly recurring task dates", () => {
    expect(nextDueAt("2026-12-16T09:00:00.000Z", "daily"))
      .toBe("2026-12-17T09:00:00.000Z");
    expect(nextDueAt("2026-12-16T09:00:00.000Z", "weekly"))
      .toBe("2026-12-23T09:00:00.000Z");
  });
});

describe("sync table schema", () => {
  it("uses existing created_at columns for legacy tables", () => {
    expect(getSyncTableConfig("study_sessions").cursorColumn).toBe("created_at");
    expect(getSyncTableConfig("sources").cursorColumn).toBe("created_at");
    expect(getSyncTableConfig("note_tags").cursorColumn).toBe("created_at");
  });

  it("uses note tag composite keys and strips local-only study metadata", () => {
    expect(getSyncRecordKey("note_tags", { note_id: "note-1", tag_id: "tag-1" }))
      .toEqual(["note-1", "tag-1"]);
    expect(toServerSyncPayload("study_sessions", {
      id: "session-1",
      updated_at: "client-only",
      deleted_at: null,
      _sync_status: "pending",
    })).toEqual({ id: "session-1" });
  });

  it("omits generated note search content when syncing", () => {
    expect(toServerSyncPayload("notes", {
      id: "note-1",
      title: "Test note",
      content_tsv: "'test':1",
      _sync_status: "pending",
    })).toEqual({
      id: "note-1",
      title: "Test note",
    });
  });
});
