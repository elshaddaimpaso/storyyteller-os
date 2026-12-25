"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  createMeeting,
  updateMeeting,
} from "@/lib/queries/relationships";
import type { Contact, Meeting } from "@/lib/schemas/relationships";
import { Modal } from "@/components/desktop/dialog";
import { Button } from "@/components/ui/button";

export function MeetingFormDialog({
  onClose,
  initial,
  today,
  contacts,
  defaultContactId,
}: {
  onClose: () => void;
  initial: Meeting | null;
  today: string;
  contacts: Contact[];
  defaultContactId?: string;
}) {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [contactId, setContactId] = useState(initial?.contact_id ?? defaultContactId ?? "");
  const [occurredOn, setOccurredOn] = useState(
    initial?.occurred_on ?? today
  );
  const [summary, setSummary] = useState(initial?.summary ?? "");
  const [actionItems, setActionItems] = useState(
    initial?.action_items ?? ""
  );

  const invalidate = () => qc.invalidateQueries({ queryKey: ["meetings"] });

  const createMut = useMutation({
    mutationFn: createMeeting,
    onSuccess: (r) => {
      if (r.error) return setError(r.error);
      invalidate();
      onClose();
    },
  });
  const updateMut = useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: Parameters<typeof updateMeeting>[1];
    }) => updateMeeting(id, input),
    onSuccess: (r) => {
      if (r.error) return setError(r.error);
      invalidate();
      onClose();
    },
  });

  const submitting = createMut.isPending || updateMut.isPending;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const input = {
      contact_id: contactId || null,
      occurred_on: occurredOn,
      summary: summary.trim(),
      action_items: actionItems.trim() || null,
    };
    if (initial) updateMut.mutate({ id: initial.id, input });
    else createMut.mutate(input);
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? "Edit meeting note" : "New meeting note"}
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && (
          <p className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        )}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium">Contact</label>
            <select
              value={contactId}
              onChange={(e) => setContactId(e.target.value)}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            >
              <option value="">None (general)</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium">Date</label>
            <input
              type="date"
              required
              value={occurredOn}
              onChange={(e) => setOccurredOn(e.target.value)}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="text-xs font-medium">Summary</label>
          <textarea
            required
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            rows={5}
            placeholder="What was discussed?"
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div>
          <label className="text-xs font-medium">Action items</label>
          <textarea
            value={actionItems}
            onChange={(e) => setActionItems(e.target.value)}
            rows={3}
            placeholder="What needs to happen next?"
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? "Saving…" : "Save"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}