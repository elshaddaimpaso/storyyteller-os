"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/local-db/db";
import { syncNow } from "@/lib/local-db/sync";
import { Button } from "@/components/ui/button";
import { CourseFormDialog } from "./course-form-dialog";

export function AcademicClient({ userId }: { userId: string }) {
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    syncNow(userId).catch(console.error);
  }, [userId]);

  const courses = useLiveQuery(
    () => db.courses.where("user_id").equals(userId).filter(c => c._sync_status !== "deleted").toArray(),
    [userId],
    []
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-6 py-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Academic</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {courses.length} course{courses.length === 1 ? "" : "s"}
          </p>
        </div>
        <Button onClick={() => setShowCreate(true)}>New course</Button>
      </div>

      {courses.length === 0 ? (
        <p className="rounded-md border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
          No courses yet. Create one to start organising your study.
        </p>
      ) : (
        <ul className="divide-y rounded-lg border bg-card">
          {courses.map((c) => (
            <li key={c.id} className="flex items-center gap-3 p-3">
              <div className="min-w-0 flex-1">
                <Link
                  href={`/academic/view?id=${c.id}`}
                  className="text-sm font-medium hover:underline"
                >
                  {c.title}
                </Link>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  {c.code && <span>{c.code}</span>}
                  {c._sync_status === "pending" && (
                    <span className="text-[10px] text-accent-amber">Syncing...</span>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {showCreate && (
        <CourseFormDialog
          key="new-course"
          userId={userId}
          initial={null}
          onClose={() => setShowCreate(false)}
        />
      )}
    </div>
  );
}