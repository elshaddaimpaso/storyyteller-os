"use client";

import { exportLocalDatabase } from "@/lib/local-db/export-db";
import { Button } from "@/components/ui/button";
import { useRef, useState } from "react";
import { importDB } from "dexie-export-import";
import { db } from "@/lib/local-db/db";
import { syncNow } from "@/lib/local-db/sync";

export function ExportButton({ userId }: { userId: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          className="border-white/10"
          onClick={async () => {
            try {
              await syncNow(userId);
              await exportLocalDatabase();
              setMessage("Backup downloaded.");
            } catch {
              setMessage("Could not create the backup.");
            }
          }}
        >
          Export all data (JSON)
        </Button>
        <Button
          type="button"
          variant="outline"
          className="border-white/10"
          onClick={() => inputRef.current?.click()}
        >
          Restore backup
        </Button>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={async (event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          try {
            await db.transaction("rw", db.tables, async () => {
              await importDB(file);
            });
            setMessage("Backup imported. Existing records were preserved.");
          } catch {
            setMessage("The backup could not be validated or imported.");
          } finally {
            event.target.value = "";
          }
        }}
      />
      {message && <p role="status" className="text-xs text-muted-foreground">{message}</p>}
    </div>
  );
}