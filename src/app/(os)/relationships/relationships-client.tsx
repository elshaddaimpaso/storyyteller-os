"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { listContacts, listFollowUps, listMeetings } from "@/lib/queries/relationships";
import type {
  Contact,
  FollowUp,
  Meeting,
} from "@/lib/schemas/relationships";
import { ContactsTab } from "./contacts-tab";
import { FollowUpsTab } from "./follow-ups-tab";
import { MeetingsTab } from "./meetings-tab";

type Tab = "contacts" | "follow-ups" | "meetings" | "timeline";

export function RelationshipsClient({
  today,
  initialContacts,
  initialFollowUps,
  initialMeetings,
}: {
  today: string;
  initialContacts: Contact[];
  initialFollowUps: FollowUp[];
  initialMeetings: Meeting[];
}) {
  const [tab, setTab] = useState<Tab>("contacts");
  const [timelineContact, setTimelineContact] = useState("all");
  const [timelineType, setTimelineType] = useState<"all" | "meeting" | "follow-up">("all");

  // Shared contacts query so all tabs see fresh data after a contact is added
  const { data: contacts = initialContacts } = useQuery({
    queryKey: ["contacts"],
    queryFn: listContacts,
    initialData: initialContacts,
  });
  const { data: followUps = initialFollowUps } = useQuery({
    queryKey: ["follow-ups"],
    queryFn: listFollowUps,
    initialData: initialFollowUps,
  });
  const { data: meetings = initialMeetings } = useQuery({
    queryKey: ["meetings"],
    queryFn: listMeetings,
    initialData: initialMeetings,
  });
  const contactById = new Map(contacts.map((contact) => [contact.id, contact]));
  const timeline = [
    ...meetings.map((meeting) => ({
      id: `meeting-${meeting.id}`,
      date: meeting.occurred_on,
      type: "meeting" as const,
      contactId: meeting.contact_id,
      contact: meeting.contact_id ? contactById.get(meeting.contact_id)?.name : null,
      title: meeting.summary,
    })),
    ...followUps.map((followUp) => ({
      id: `follow-up-${followUp.id}`,
      date: followUp.due_on,
      type: "follow-up" as const,
      contactId: followUp.contact_id,
      contact: followUp.contact_id ? contactById.get(followUp.contact_id)?.name : null,
      title: followUp.title,
      status: followUp.status,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  const visibleTimeline = timeline.filter((item) =>
    (timelineContact === "all" || item.contactId === timelineContact) &&
    (timelineType === "all" || item.type === timelineType)
  );
  const liveOverdueFollowUps = followUps.filter(
    (followUp) => followUp.status === "open" && followUp.due_on < today
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-6 py-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Relationships</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Lightweight records. No surveillance, no sensitive profiling.
        </p>
      </div>

      <div className="flex gap-1 border-b">
        {(
          [
            ["contacts", "Contacts"],
            ["follow-ups", "Follow-ups"],
            ["meetings", "Meetings"],
            ["timeline", "Timeline"],
          ] as [Tab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm transition-colors ${
              tab === key
                ? "border-foreground text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "contacts" && (
        <ContactsTab
          today={today}
          initialContacts={contacts}
          meetings={meetings}
          followUps={followUps}
        />
      )}
      {tab === "follow-ups" && (
        <FollowUpsTab
          today={today}
          initialFollowUps={followUps}
          contacts={contacts}
        />
      )}
      {tab === "meetings" && (
        <MeetingsTab
          today={today}
          initialMeetings={meetings}
          contacts={contacts}
        />
      )}
      {tab === "timeline" && (
        <section className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Filter timeline by contact"
              value={timelineContact}
              onChange={(event) => setTimelineContact(event.target.value)}
              className="h-9 rounded-md border bg-background px-2 text-sm"
            >
              <option value="all">All contacts</option>
              {contacts.map((contact) => <option key={contact.id} value={contact.id}>{contact.name}</option>)}
            </select>
            <select
              aria-label="Filter timeline by activity"
              value={timelineType}
              onChange={(event) => setTimelineType(event.target.value as typeof timelineType)}
              className="h-9 rounded-md border bg-background px-2 text-sm"
            >
              <option value="all">All activity</option>
              <option value="meeting">Meetings</option>
              <option value="follow-up">Follow-ups</option>
            </select>
          </div>
          {liveOverdueFollowUps.length > 0 && (
            <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-4">
              <p className="text-sm font-semibold text-destructive">
                {liveOverdueFollowUps.length} follow-up{liveOverdueFollowUps.length === 1 ? "" : "s"} overdue
              </p>
              <p className="mt-1 text-xs text-muted-foreground">Review your open follow-ups to keep promises on track.</p>
            </div>
          )}
          {visibleTimeline.length === 0 ? (
            <p className="rounded-xl border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
              No activity matches these filters.
            </p>
          ) : (
            <ol className="relative space-y-3 border-l border-white/10 pl-4">
              {visibleTimeline.map((item) => (
                <li key={item.id} className="relative rounded-xl border bg-card p-4">
                  <span className="absolute -left-[21px] top-5 size-2.5 rounded-full border-2 border-background bg-[var(--accent-primary)]" />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                      {item.type}{item.contact ? ` · ${item.contact}` : ""}
                    </p>
                    <time className="text-[10px] text-muted-foreground">
                      {new Date(`${item.date}T12:00:00`).toLocaleDateString()}
                    </time>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm">
                    {item.type === "meeting" ? item.title : item.title}
                  </p>
                  {item.type === "follow-up" && (
                    <span className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-[10px] ${item.status === "done" ? "bg-green-500/10 text-green-700" : item.status === "open" && item.date < today ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground"}`}>
                      {item.status === "open" && item.date < today ? "Overdue" : item.status}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          )}
        </section>
      )}
    </div>
  );
}