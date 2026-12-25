"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  listContacts,
  deleteContact,
} from "@/lib/queries/relationships";
import type { Contact } from "@/lib/schemas/relationships";
import type { FollowUp, Meeting } from "@/lib/schemas/relationships";
import { Button } from "@/components/ui/button";
import { ContactFormDialog } from "./contact-form-dialog";
import { Modal } from "@/components/desktop/dialog";
import { FollowUpFormDialog } from "./follow-up-form-dialog";
import { MeetingFormDialog } from "./meeting-form-dialog";

export function ContactsTab({
  today,
  initialContacts,
  meetings,
  followUps,
}: {
  today: string;
  initialContacts: Contact[];
  meetings: Meeting[];
  followUps: FollowUp[];
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState<{
    open: boolean;
    editing: Contact | null;
  }>({ open: false, editing: null });
  const [query, setQuery] = useState("");
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [quickAction, setQuickAction] = useState<{ type: "meeting" | "follow-up"; contactId: string } | null>(null);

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
  const filteredContacts = contacts.filter((contact) =>
    [contact.name, contact.relationship, contact.email, contact.phone]
      .filter(Boolean)
      .some((value) => value?.toLowerCase().includes(query.trim().toLowerCase()))
  );
  const latestMeetingByContact = new Map<string, Meeting>();
  for (const meeting of meetings) {
    if (!meeting.contact_id) continue;
    const current = latestMeetingByContact.get(meeting.contact_id);
    if (!current || meeting.occurred_on > current.occurred_on) {
      latestMeetingByContact.set(meeting.contact_id, meeting);
    }
  }
  const followUpCountByContact = new Map<string, number>();
  const overdueFollowUpCountByContact = new Map<string, number>();
  for (const followUp of followUps) {
    if (followUp.contact_id && followUp.status === "open") {
      followUpCountByContact.set(followUp.contact_id, (followUpCountByContact.get(followUp.contact_id) ?? 0) + 1);
      if (followUp.due_on < today) {
        overdueFollowUpCountByContact.set(followUp.contact_id, (overdueFollowUpCountByContact.get(followUp.contact_id) ?? 0) + 1);
      }
    }
  }
  const contactActivity = selectedContact
    ? [
        ...meetings
          .filter((meeting) => meeting.contact_id === selectedContact.id)
          .map((meeting) => ({
            id: `meeting-${meeting.id}`,
            date: meeting.occurred_on,
            type: "Meeting",
            text: meeting.summary,
            detail: meeting.action_items,
          })),
        ...followUps
          .filter((followUp) => followUp.contact_id === selectedContact.id)
          .map((followUp) => ({
            id: `follow-up-${followUp.id}`,
            date: followUp.due_on,
            type: `Follow-up · ${followUp.status}`,
            text: followUp.title,
            detail: followUp.notes,
          })),
      ].sort((a, b) => b.date.localeCompare(a.date))
    : [];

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

      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Find a contact..."
        aria-label="Search contacts"
        className="w-full rounded-xl border bg-card px-3 py-2.5 text-sm"
      />

      {filteredContacts.length === 0 ? (
        <p className="rounded-md border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
          No contacts yet. Add people you want to stay meaningfully connected
          with.
        </p>
      ) : (
        <ul className="divide-y rounded-lg border bg-card">
          {filteredContacts.map((c) => {
            const latestMeeting = latestMeetingByContact.get(c.id);
            const openFollowUps = followUpCountByContact.get(c.id) ?? 0;
            return (
            <li key={c.id} className="flex items-start gap-3 p-3">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">{c.name}</div>
                {c.relationship && (
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {c.relationship}
                  </div>
                )}
                <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted-foreground">
                  {c.phone && <a href={`tel:${c.phone}`} className="hover:text-foreground hover:underline">{c.phone}</a>}
                  {c.email && <a href={`mailto:${c.email}`} className="hover:text-foreground hover:underline">{c.email}</a>}
                  {latestMeeting && (
                    <span>
                      Last connected {new Date(`${latestMeeting.occurred_on}T12:00:00`).toLocaleDateString()}
                      {" · "}
                      {Math.max(0, Math.floor((new Date(`${today}T12:00:00`).getTime() - new Date(`${latestMeeting.occurred_on}T12:00:00`).getTime()) / 86_400_000))}d ago
                    </span>
                  )}
                  {openFollowUps > 0 && (
                    <span className="text-[var(--accent-primary)]">{openFollowUps} open follow-up{openFollowUps === 1 ? "" : "s"}</span>
                  )}
                  {(overdueFollowUpCountByContact.get(c.id) ?? 0) > 0 && (
                    <span className="font-medium text-destructive">
                      {overdueFollowUpCountByContact.get(c.id)} overdue
                    </span>
                  )}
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
              <div className="flex shrink-0 flex-wrap justify-end gap-2 text-xs">
                <button
                  onClick={() => setSelectedContact(c)}
                  className="text-[var(--accent-primary)] hover:underline"
                >
                  Details
                </button>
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
            );
          })}
        </ul>
      )}

      {form.open && (
        <ContactFormDialog
          key={form.editing?.id ?? "new-contact"}
          initial={form.editing}
          onClose={() => setForm({ open: false, editing: null })}
        />
      )}
      {selectedContact && (
        <Modal open onClose={() => setSelectedContact(null)} title={selectedContact.name} size="wide">
          <div className="space-y-5">
            <div>
              {selectedContact.relationship && <p className="text-sm text-muted-foreground">{selectedContact.relationship}</p>}
              <div className="mt-2 flex flex-wrap gap-4 text-sm">
                {selectedContact.phone && <a href={`tel:${selectedContact.phone}`} className="text-[var(--accent-primary)] hover:underline">{selectedContact.phone}</a>}
                {selectedContact.email && <a href={`mailto:${selectedContact.email}`} className="text-[var(--accent-primary)] hover:underline">{selectedContact.email}</a>}
              </div>
              {selectedContact.notes && <p className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">{selectedContact.notes}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => {
                setSelectedContact(null);
                setQuickAction({ type: "meeting", contactId: selectedContact.id });
              }}>Log meeting</Button>
              <Button size="sm" variant="outline" onClick={() => {
                setSelectedContact(null);
                setQuickAction({ type: "follow-up", contactId: selectedContact.id });
              }}>Add follow-up</Button>
              <Button size="sm" variant="outline" onClick={() => {
                setSelectedContact(null);
                setForm({ open: true, editing: selectedContact });
              }}>Edit contact</Button>
            </div>
            <section>
              <h3 className="mb-2 text-sm font-semibold">Activity</h3>
              {contactActivity.length === 0 ? (
                <p className="rounded-lg border bg-muted/40 p-4 text-sm text-muted-foreground">No meetings or follow-ups for this contact yet.</p>
              ) : (
                <ol className="max-h-72 space-y-2 overflow-y-auto">
                  {contactActivity.map((item) => (
                    <li key={item.id} className="rounded-lg border bg-card p-3">
                      <div className="flex justify-between gap-3 text-[10px] text-muted-foreground">
                        <span>{item.type}</span><time>{new Date(`${item.date}T12:00:00`).toLocaleDateString()}</time>
                      </div>
                      <p className="mt-1 whitespace-pre-wrap text-sm">{item.text}</p>
                      {item.detail && <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">{item.detail}</p>}
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        </Modal>
      )}
      {quickAction?.type === "meeting" && (
        <MeetingFormDialog
          onClose={() => setQuickAction(null)}
          initial={null}
          today={today}
          contacts={contacts}
          defaultContactId={quickAction.contactId}
        />
      )}
      {quickAction?.type === "follow-up" && (
        <FollowUpFormDialog
          onClose={() => setQuickAction(null)}
          initial={null}
          today={today}
          contacts={contacts}
          defaultContactId={quickAction.contactId}
        />
      )}
    </div>
  );
}