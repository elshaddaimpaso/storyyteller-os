"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchEvents,
  createEvent,
  updateEvent,
  deleteEvent,
} from "@/lib/queries/events";
import type { CalendarEvent } from "@/lib/schemas/productivity";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/desktop/dialog";

function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function groupByDate(events: CalendarEvent[]): Map<string, CalendarEvent[]> {
  const map = new Map<string, CalendarEvent[]>();
  for (const ev of events) {
    const key = new Date(ev.starts_at).toLocaleDateString(undefined, {
      weekday: "long",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    const arr = map.get(key) ?? [];
    arr.push(ev);
    map.set(key, arr);
  }
  return map;
}

export function CalendarClient({
  initialEvents,
}: {
  initialEvents: CalendarEvent[];
}) {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<CalendarEvent | null>(null);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const id = setTimeout(tick, 0);
    return () => clearTimeout(id);
  }, []);

  const { data: events = initialEvents } = useQuery({
    queryKey: ["events"],
    queryFn: fetchEvents,
    initialData: initialEvents,
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["events"] });

  const deleteMut = useMutation({
    mutationFn: deleteEvent,
    onSuccess: invalidate,
  });

  const upcoming =
    now === null
      ? events
      : events.filter((e) => new Date(e.ends_at).getTime() >= now);
  const past =
    now === null
      ? []
      : events
          .filter((e) => new Date(e.ends_at).getTime() < now)
          .sort((a, b) => new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime());
  const upcomingGrouped = groupByDate(upcoming);
  const pastGrouped = groupByDate(past);

  function renderEventGroups(groups: Map<string, CalendarEvent[]>) {
    return Array.from(groups.entries()).map(([dateLabel, items]) => (
      <section key={dateLabel}>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {dateLabel}
        </h3>
        <ul className="divide-y rounded-lg border bg-card">
          {items.map((ev) => (
            <li key={ev.id} className="flex items-start gap-3 p-3">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">{ev.title}</div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {ev.all_day
                    ? "All day"
                    : `${new Date(ev.starts_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })} – ${new Date(ev.ends_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}`}
                  {ev.location && ` · ${ev.location}`}
                </div>
                {ev.description && (
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                    {ev.description}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2 text-xs">
                <button
                  onClick={() => {
                    setEditing(ev);
                    setShowForm(true);
                  }}
                  className="text-muted-foreground hover:text-foreground"
                >
                  Edit
                </button>
                <button
                  onClick={() => {
                    if (confirm("Delete this event?")) deleteMut.mutate(ev.id);
                  }}
                  className="text-muted-foreground hover:text-destructive"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    ));
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-6 py-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Calendar</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {upcoming.length} upcoming · {past.length} past
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
        >
          New event
        </Button>
      </div>

      <div className="space-y-6">
        <section className="space-y-4">
          <h2 className="text-sm font-semibold">Upcoming events</h2>
          {upcoming.length === 0 ? (
            <p className="rounded-md border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
              No upcoming events. Create one to see it here.
            </p>
          ) : (
            renderEventGroups(upcomingGrouped)
          )}
        </section>

        {past.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-sm font-semibold">Past events</h2>
            {renderEventGroups(pastGrouped)}
          </section>
        )}
      </div>

      {showForm && (
        <EventFormDialog
          key={editing?.id ?? "new"}
          onClose={() => {
            setShowForm(false);
            setEditing(null);
          }}
          initial={editing}
        />
      )}
    </div>
  );
}

function EventFormDialog({
  onClose,
  initial,
}: {
  onClose: () => void;
  initial: CalendarEvent | null;
}) {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [location, setLocation] = useState(initial?.location ?? "");
  const [startsAt, setStartsAt] = useState(
    toLocalInput(initial?.starts_at ?? null)
  );
  const [endsAt, setEndsAt] = useState(toLocalInput(initial?.ends_at ?? null));
  const [allDay, setAllDay] = useState(initial?.all_day ?? false);

  const invalidate = () => qc.invalidateQueries({ queryKey: ["events"] });

  const createMut = useMutation({
    mutationFn: createEvent,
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
      input: Parameters<typeof updateEvent>[1];
    }) => updateEvent(id, input),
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
    if (!startsAt || !endsAt) {
      return setError("Start and end times are required.");
    }
    const input = {
      title: title.trim(),
      description: description.trim() || null,
      location: location.trim() || null,
      starts_at: new Date(startsAt).toISOString(),
      ends_at: new Date(endsAt).toISOString(),
      all_day: allDay,
    };
    if (initial) updateMut.mutate({ id: initial.id, input });
    else createMut.mutate(input);
  }

  return (
    <Modal open onClose={onClose} title={initial ? "Edit event" : "New event"}>
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && (
          <p className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        )}
        <div>
          <label className="text-xs font-medium">Title</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div>
          <label className="text-xs font-medium">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div>
          <label className="text-xs font-medium">Location</label>
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={allDay}
            onChange={(e) => setAllDay(e.target.checked)}
          />
          All day
        </label>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium">Starts</label>
            <input
              type="datetime-local"
              required
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium">Ends</label>
            <input
              type="datetime-local"
              required
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
          </div>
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