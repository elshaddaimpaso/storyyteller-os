"use client";

import { useState } from "react";
import type { LocalCommitment } from "@/lib/local-db/db";
import { Button } from "@/components/ui/button";
import { CommitmentFormDialog } from "./commitment-form-dialog";

export function CommitmentsTab({
  userId,
  commitments,
}: {
  userId: string;
  commitments: LocalCommitment[];
}) {
  const [form, setForm] = useState<{ open: boolean; editing: LocalCommitment | null }>({ open: false, editing: null });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{commitments.length} commitment{commitments.length === 1 ? "" : "s"}</p>
        <Button onClick={() => setForm({ open: true, editing: null })}>New commitment</Button>
      </div>

      {commitments.length === 0 ? (
        <p className="rounded-md border bg-muted/40 p-6 text-center text-sm text-muted-foreground">No commitments yet.</p>
      ) : (
        <ul className="divide-y rounded-lg border bg-card">
          {commitments.map((c) => (
            <li key={c.id} className="flex items-start gap-3 p-3">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">{c.title}</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  {c.owner && <span>{c.owner}</span>}
                  {c.deadline && <span>Due {new Date(c.deadline).toLocaleDateString()}</span>}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {form.open && (
        <CommitmentFormDialog key={form.editing?.id ?? "new"} userId={userId} initial={form.editing} onClose={() => setForm({ open: false, editing: null })} />
      )}
    </div>
  );
}