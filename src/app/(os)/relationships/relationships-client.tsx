"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { listContacts } from "@/lib/queries/relationships";
import type {
  Contact,
  FollowUp,
  Meeting,
} from "@/lib/schemas/relationships";
import { ContactsTab } from "./contacts-tab";
import { FollowUpsTab } from "./follow-ups-tab";
import { MeetingsTab } from "./meetings-tab";

type Tab = "contacts" | "follow-ups" | "meetings";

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

  // Shared contacts query so all tabs see fresh data after a contact is added
  const { data: contacts = initialContacts } = useQuery({
    queryKey: ["contacts"],
    queryFn: listContacts,
    initialData: initialContacts,
  });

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

      {tab === "contacts" && <ContactsTab initialContacts={contacts} />}
      {tab === "follow-ups" && (
        <FollowUpsTab
          today={today}
          initialFollowUps={initialFollowUps}
          contacts={contacts}
        />
      )}
      {tab === "meetings" && (
        <MeetingsTab
          today={today}
          initialMeetings={initialMeetings}
          contacts={contacts}
        />
      )}
    </div>
  );
}