export type SyncRecord = Record<string, unknown>;

type SyncTableConfig = {
  cursorColumn: "created_at" | "updated_at";
  hasDeletedAt: boolean;
  keyColumns: readonly string[];
  clientOnlyColumns?: readonly string[];
};

const defaultConfig: SyncTableConfig = {
  cursorColumn: "updated_at",
  hasDeletedAt: true,
  keyColumns: ["id"],
};

const tableConfigs: Partial<Record<string, SyncTableConfig>> = {
  notes: {
    cursorColumn: "updated_at",
    hasDeletedAt: true,
    keyColumns: ["id"],
    clientOnlyColumns: ["content_tsv"],
  },
  habit_logs: {
    cursorColumn: "updated_at",
    hasDeletedAt: false,
    keyColumns: ["id"],
  },
  study_sessions: {
    cursorColumn: "created_at",
    hasDeletedAt: false,
    keyColumns: ["id"],
    clientOnlyColumns: ["updated_at", "deleted_at"],
  },
  sources: {
    cursorColumn: "created_at",
    hasDeletedAt: false,
    keyColumns: ["id"],
  },
  note_tags: {
    cursorColumn: "created_at",
    hasDeletedAt: false,
    keyColumns: ["note_id", "tag_id"],
  },
  notifications: {
    cursorColumn: "created_at",
    hasDeletedAt: false,
    keyColumns: ["id"],
  },
  tags: {
    cursorColumn: "created_at",
    hasDeletedAt: true,
    keyColumns: ["id"],
  },
};

export function getSyncTableConfig(tableName: string): SyncTableConfig {
  return tableConfigs[tableName] ?? defaultConfig;
}

export function getSyncRecordKey(tableName: string, record: SyncRecord): string | [string, string] {
  const columns = getSyncTableConfig(tableName).keyColumns;
  const values = columns.map((column) => record[column]);
  if (values.some((value) => typeof value !== "string" || !value)) {
    throw new Error(`Missing key column for ${tableName} sync record.`);
  }
  return values.length === 2 ? [values[0] as string, values[1] as string] : values[0] as string;
}

export function getSyncRecordTimestamp(tableName: string, record: SyncRecord): string | null {
  const value = record[getSyncTableConfig(tableName).cursorColumn];
  return typeof value === "string" ? value : null;
}

export function toServerSyncPayload(tableName: string, record: SyncRecord): SyncRecord {
  const payload = { ...record };
  delete payload._sync_status;
  for (const column of getSyncTableConfig(tableName).clientOnlyColumns ?? []) {
    delete payload[column];
  }
  return payload;
}
