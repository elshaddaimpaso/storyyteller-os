"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  listCommitments,
  deleteCommitment,
  setCommitmentStatus,
} from "@/lib/queries/habits";
import type {
  Commitment,
  CommitmentStatus,
} from "@/lib/schemas/accountability";
import { Button } from "@/components/ui/button";
import { CommitmentFormDialog } from "./commitment-form-dialog";

const statusOrder: CommitmentStatus[] = ["open", "done", "dropped"];
const statusLabel: Record<CommitmentStatus, string> = {
  open: "Open",
  done: "Done",
  dropped: "Dropped",
};

export function CommitmentsTab({
  initialCommitments,
}: {
  initialCommitments: Commitment[];
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState<{
    open: boolean;
    editing: Commitment | null;
  }>({ open: false, editing: null });

  const { data: commitments = initialCommitments } = useQuery({
    queryKey: ["commitments"],
    queryFn: listCommitments,
    initialData: initialCommitments,
  });

  const invalidate = () =>
    qc.invalidateQueries({ queryKey: ["commitments"] });

  const statusMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: CommitmentStatus }) =>
      setCommitmentStatus(id, status),
    onSuccess: invalidate,
  });
  const deleteMut = useMutation({ mutationFn: deleteCommitment, onSuccess: invalidate });

  const byStatus = (s: CommitmentStatus) =>
    commitments.filter((c) => c.status === s);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {commitments.length} commitment{commitments.length === 1 ? "" : "s"}
        </p>
        <Button onClick={() => setForm({ open: true, editing: null })}>
          New commitment
        </Button>
      </div>

      {commitments.length === 0 ? (
        <p className="rounded-md border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
          No commitments yet. Record what you have promised to others (and to
          yourself).
        </p>
      ) : (
        statusOrder.map((status) => {
          const list = byStatus(status);
          if (list.length === 0) return null;
          return (
            <section key={status} className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {statusLabel[status]} · {list.length}
              </h2>
              <ul className="divide-y rounded-lg border bg-card">
                {list.map((c) => {
                  const overdue =
                    c.deadline &&
                    c.status === "open" &&
                    new Date(c.deadline).getTime() < Date.now();
                  return (
                    <li key={c.id} className="flex items-start gap-3 p-3">
                      <input
                        type="checkbox"
                        checked={c.status === "done"}
                        onChange={(e) =>
                          statusMut.mutate({
                            id: c.id,
                            status: e.target.checked ? "done" : "open",
                          })
                        }
                        className="mt-1 size-4"
                        aria-label="Toggle commitment completion"
                      />
                      <div className="min-w-0 flex-1">
                        <div
                          className={`text-sm font-medium ${
                            c.status === "done"
                              ? "line-through text-muted-foreground"
                              : ""
                          }`}
                        >
                          {c.title}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          {c.owner && <span>{c.owner}</span>}
                          {c.owner && c.deadline && <span>·</span>}
                          {c.deadline && (
                            <span className={overdue ? "text-destructive" : ""}>
                              Due {new Date(c.deadline).toLocaleDateString()}
                              {overdue && " (overdue)"}
                            </span>
                          )}
                        </div>
                        {c.description && (
                          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                            {c.description}
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1 text-xs">
                        <button
                          onClick={() => setForm({ open: true, editing: c })}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          Edit
                        </button>
                        {c.status !== "dropped" && (
                          <button
                            onClick={() =>
                              statusMut.mutate({ id: c.id, status: "dropped" })
                            }
                            className="text-muted-foreground hover:text-foreground"
                          >
                            Drop
                          </button>
                        )}
                        <button
                          onClick={() => {
                            if (confirm(`Delete "${c.title}"?`))
                              deleteMut.mutate(c.id);
                          }}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          Delete
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })
      )}

      {form.open && (
        <CommitmentFormDialog
          key={form.editing?.id ?? "new-commitment"}
          initial={form.editing}
          onClose={() => setForm({ open: false, editing: null })}
        />
      )}
    </div>
  );
}