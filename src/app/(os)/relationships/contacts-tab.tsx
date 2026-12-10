"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  listContacts,
  deleteContact,
} from "@/lib/queries/relationships";
import type { Contact } from "@/lib/schemas/relationships";
import { Button } from "@/components/ui/button";
import { ContactFormDialog } from "./contact-form-dialog";

export function ContactsTab({
  initialContacts,
}: {
  initialContacts: Contact[];
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState<{
    open: boolean;
    editing: Contact | null;
  }>({ open: false, editing: null });

  const { data: contacts = initialContacts } = useQuery({
    queryKey: ["contacts"],
    queryFn: listContacts,
    initialData: initialContacts,
  });

  const invalidate = () =>
    qc.invalidateQueries({ queryKey: ["contacts"] });

  const deleteMut = useMutation({
    mutationFn: deleteContact,
    onSuccess: invalidate,
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {contacts.length} contact{contacts.length === 1 ? "" : "s"}
        </p>
        <Button onClick={() => setForm({ open: true, editing: null })}>
          New contact
        </Button>
      </div>

      {contacts.length === 0 ? (
        <p className="rounded-md border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
          No contacts yet. Add people you want to stay meaningfully connected
          with.
        </p>
      ) : (
        <ul className="divide-y rounded-lg border bg-card">
          {contacts.map((c) => (
            <li key={c.id} className="flex items-start gap-3 p-3">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">{c.name}</div>
                {c.relationship && (
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {c.relationship}
                  </div>
                )}
                <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted-foreground">
                  {c.phone && <span>{c.phone}</span>}
                  {c.email && <span>{c.email}</span>}
                  {c.important_date && (
                    <span>
                      {c.important_date_label || "Date"}:{" "}
                      {new Date(
                        c.important_date + "T00:00:00"
                      ).toLocaleDateString()}
                    </span>
                  )}
                </div>
                {c.notes && (
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                    {c.notes}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 gap-2 text-xs">
                <button
                  onClick={() => setForm({ open: true, editing: c })}
                  className="text-muted-foreground hover:text-foreground"
                >
                  Edit
                </button>
                <button
                  onClick={() => {
                    if (confirm(`Delete contact "${c.name}"?`))
                      deleteMut.mutate(c.id);
                  }}
                  className="text-muted-foreground hover:text-destructive"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {form.open && (
        <ContactFormDialog
          key={form.editing?.id ?? "new-contact"}
          initial={form.editing}
          onClose={() => setForm({ open: false, editing: null })}
        />
      )}
    </div>
  );
}