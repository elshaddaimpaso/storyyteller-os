"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  listFollowUps,
  deleteFollowUp,
  setFollowUpStatus,
} from "@/lib/queries/relationships";
import type {
  Contact,
  FollowUp,
  FollowUpStatus,
} from "@/lib/schemas/relationships";
import { Button } from "@/components/ui/button";
import { FollowUpFormDialog } from "./follow-up-form-dialog";

const statusOrder: FollowUpStatus[] = ["open", "done", "skipped"];
const statusLabel: Record<FollowUpStatus, string> = {
  open: "Open",
  done: "Done",
  skipped: "Skipped",
};

export function FollowUpsTab({
  today,
  initialFollowUps,
  contacts,
}: {
  today: string;
  initialFollowUps: FollowUp[];
  contacts: Contact[];
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState<{
    open: boolean;
    editing: FollowUp | null;
  }>({ open: false, editing: null });

  const { data: followUps = initialFollowUps } = useQuery({
    queryKey: ["follow-ups"],
    queryFn: listFollowUps,
    initialData: initialFollowUps,
  });

  const invalidate = () =>
    qc.invalidateQueries({ queryKey: ["follow-ups"] });

  const statusMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: FollowUpStatus }) =>
      setFollowUpStatus(id, status),
    onSuccess: invalidate,
  });
  const deleteMut = useMutation({
    mutationFn: deleteFollowUp,
    onSuccess: invalidate,
  });

  const contactById = new Map(contacts.map((c) => [c.id, c]));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {followUps.length} follow-up{followUps.length === 1 ? "" : "s"}
        </p>
        <Button onClick={() => setForm({ open: true, editing: null })}>
          New follow-up
        </Button>
      </div>

      {followUps.length === 0 ? (
        <p className="rounded-md border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
          No follow-ups yet. Track what you promised to check back on.
        </p>
      ) : (
        statusOrder.map((status) => {
          const list = followUps.filter((f) => f.status === status);
          if (list.length === 0) return null;
          return (
            <section key={status} className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {statusLabel[status]} · {list.length}
              </h2>
              <ul className="divide-y rounded-lg border bg-card">
                {list.map((f) => {
                  const overdue =
                    f.status === "open" &&
                    new Date(f.due_on + "T00:00:00").getTime() <
                      new Date(today + "T00:00:00").getTime();
                  const contact = f.contact_id
                    ? contactById.get(f.contact_id)
                    : null;
                  return (
                    <li key={f.id} className="flex items-start gap-3 p-3">
                      <input
                        type="checkbox"
                        checked={f.status === "done"}
                        onChange={(e) =>
                          statusMut.mutate({
                            id: f.id,
                            status: e.target.checked ? "done" : "open",
                          })
                        }
                        className="mt-1 size-4"
                        aria-label="Mark as done"
                      />
                      <div className="min-w-0 flex-1">
                        <div
                          className={`text-sm font-medium ${
                            f.status === "done"
                              ? "line-through text-muted-foreground"
                              : ""
                          }`}
                        >
                          {f.title}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          {contact && <span>{contact.name}</span>}
                          {contact && <span>·</span>}
                          <span className={overdue ? "text-destructive" : ""}>
                            Due{" "}
                            {new Date(
                              f.due_on + "T00:00:00"
                            ).toLocaleDateString()}
                            {overdue && " (overdue)"}
                          </span>
                        </div>
                        {f.notes && (
                          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                            {f.notes}
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1 text-xs">
                        <button
                          onClick={() => setForm({ open: true, editing: f })}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          Edit
                        </button>
                        {f.status === "open" && (
                          <button
                            onClick={() =>
                              statusMut.mutate({ id: f.id, status: "skipped" })
                            }
                            className="text-muted-foreground hover:text-foreground"
                          >
                            Skip
                          </button>
                        )}
                        <button
                          onClick={() => {
                            if (confirm(`Delete "${f.title}"?`))
                              deleteMut.mutate(f.id);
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
        <FollowUpFormDialog
          key={form.editing?.id ?? "new-follow-up"}
          today={today}
          contacts={contacts}
          initial={form.editing}
          onClose={() => setForm({ open: false, editing: null })}
        />
      )}
    </div>
  );
}