import Dexie, { type Table } from "dexie";
import type { Task } from "@/lib/schemas/productivity";

export type LocalTask = Task & {
  _sync_status: "synced" | "pending" | "deleted";
};

export type SyncOperation = {
  id?: number;
  type: "CREATE" | "UPDATE" | "DELETE";
  table: "tasks";
  // The payload is either a full task object or just the ID for deletions
  payload: LocalTask | { id: string };
  timestamp: number;
};

export class StoryOSDatabase extends Dexie {
  tasks!: Table<LocalTask, string>;
  sync_queue!: Table<SyncOperation, number>;

  constructor() {
    super("story-os-local");
    this.version(1).stores({
      tasks: "id, user_id, status, _sync_status, updated_at",
      sync_queue: "++id, type, table, timestamp",
    });
  }
}

export const db = new StoryOSDatabase();