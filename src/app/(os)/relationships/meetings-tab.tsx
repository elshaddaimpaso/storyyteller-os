"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  listMeetings,
  deleteMeeting,
} from "@/lib/queries/relationships";
import type { Contact, Meeting } from "@/lib/schemas/relationships";
import { Button } from "@/components/ui/button";
import { MeetingFormDialog } from "./meeting-form-dialog";

export function MeetingsTab({
  today,
  initialMeetings,
  contacts,
}: {
  today: string;
  initialMeetings: Meeting[];
  contacts: Contact[];
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState<{
    open: boolean;
    editing: Meeting | null;
  }>({ open: false, editing: null });

  const { data: meetings = initialMeetings } = useQuery({
    queryKey: ["meetings"],
    queryFn: listMeetings,
    initialData: initialMeetings,
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["meetings"] });

  const deleteMut = useMutation({
    mutationFn: deleteMeeting,
    onSuccess: invalidate,
  });

  const contactById = new Map(contacts.map((c) => [c.id, c]));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {meetings.length} meeting{meetings.length === 1 ? "" : "s"}
        </p>
        <Button onClick={() => setForm({ open: true, editing: null })}>
          New meeting note
        </Button>
      </div>

      {meetings.length === 0 ? (
        <p className="rounded-md border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
          No meeting notes yet. Record what matters from your conversations.
        </p>
      ) : (
        <ul className="space-y-3">
          {meetings.map((m) => {
            const contact = m.contact_id
              ? contactById.get(m.contact_id)
              : null;
            return (
              <li key={m.id} className="rounded-lg border bg-card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium">
                      {contact ? contact.name : "General"}
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      {new Date(
                        m.occurred_on + "T00:00:00"
                      ).toLocaleDateString(undefined, {
                        weekday: "long",
                        month: "long",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2 text-xs">
                    <button
                      onClick={() => setForm({ open: true, editing: m })}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        if (confirm("Delete this meeting note?"))
                          deleteMut.mutate(m.id);
                      }}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">
                  {m.summary}
                </p>
                {m.action_items && (
                  <div className="mt-2 rounded-md border bg-muted/40 p-2 text-xs">
                    <span className="font-medium text-muted-foreground">
                      Action items:{" "}
                    </span>
                    <span className="whitespace-pre-wrap">{m.action_items}</span>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {form.open && (
        <MeetingFormDialog
          key={form.editing?.id ?? "new-meeting"}
          today={today}
          contacts={contacts}
          initial={form.editing}
          onClose={() => setForm({ open: false, editing: null })}
        />
      )}
    </div>
  );
}