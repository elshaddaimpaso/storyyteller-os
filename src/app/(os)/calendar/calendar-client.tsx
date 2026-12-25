"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  MapPin,
  Clock3,
} from "lucide-react";
import {
  fetchEvents,
  createEvent,
  updateEvent,
  deleteEvent,
} from "@/lib/queries/events";
import type { CalendarEvent } from "@/lib/schemas/productivity";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { Modal } from "@/components/desktop/dialog";

type CalendarView = "month" | "week" | "day" | "agenda";

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return startOfDay(result);
}

function sameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function startOfWeek(date: Date) {
  return addDays(startOfDay(date), -date.getDay());
}

function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function eventDateInput(date: Date) {
  return toLocalInput(date.toISOString());
}

function eventOnDay(event: CalendarEvent, day: Date) {
  const start = new Date(event.starts_at);
  const end = new Date(event.ends_at);
  const dayStart = startOfDay(day);
  const dayEnd = addDays(dayStart, 1);
  return start < dayEnd && end >= dayStart;
}

function formatMonthTitle(date: Date) {
  return date.toLocaleDateString([], { month: "long", year: "numeric" });
}

function formatAgendaDate(date: Date) {
  return date.toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

export function CalendarClient({
  initialEvents,
}: {
  initialEvents: CalendarEvent[];
}) {
  const qc = useQueryClient();
  const [view, setView] = useState<CalendarView>("month");
  const [selectedDate, setSelectedDate] = useState(() => startOfDay(new Date()));
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<CalendarEvent | null>(null);
  const [defaultStart, setDefaultStart] = useState<string | null>(null);
  const [defaultEnd, setDefaultEnd] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const { data: events = initialEvents } = useQuery({
    queryKey: ["events"],
    queryFn: fetchEvents,
    initialData: initialEvents,
  });

  const deleteMut = useMutation({
    mutationFn: deleteEvent,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["events"] }),
  });

  const filteredEvents = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return events;
    return events.filter((event) =>
      [event.title, event.description, event.location]
        .filter(Boolean)
        .some((value) => value?.toLowerCase().includes(query))
    );
  }, [events, search]);

  const openCreate = (date: Date, hour?: number) => {
    const start = new Date(date);
    if (hour !== undefined) start.setHours(hour, 0, 0, 0);
    const end = new Date(start);
    end.setHours(start.getHours() + 1);
    setEditing(null);
    setDefaultStart(eventDateInput(start));
    setDefaultEnd(eventDateInput(end));
    setShowForm(true);
  };

  const openEdit = (event: CalendarEvent) => {
    setEditing(event);
    setDefaultStart(null);
    setDefaultEnd(null);
    setShowForm(true);
  };

  const navigate = (direction: -1 | 1) => {
    setSelectedDate((date) => {
      if (view === "month") {
        return new Date(date.getFullYear(), date.getMonth() + direction, 1);
      }
      if (view === "week") return addDays(date, direction * 7);
      if (view === "day") return addDays(date, direction);
      return addDays(date, direction * 7);
    });
  };

  const title =
    view === "month"
      ? formatMonthTitle(selectedDate)
      : view === "week"
        ? `Week of ${selectedDate.toLocaleDateString([], { month: "short", day: "numeric" })}`
        : view === "day"
          ? selectedDate.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })
          : "Upcoming schedule";

  return (
    <div className="mx-auto flex h-full max-w-[1600px] flex-col px-3 py-4 sm:px-6 sm:py-6">
      <GlassCard className="flex min-h-0 flex-1 flex-col">
        <header className="flex flex-col gap-3 border-b border-white/10 p-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-center gap-2">
            <Button
              onClick={() => openCreate(selectedDate)}
              className="bg-[var(--accent-primary)] text-black hover:brightness-110"
            >
              <Plus className="size-4" />
              <span className="hidden sm:inline">Create</span>
            </Button>
            <Button variant="outline" onClick={() => setSelectedDate(startOfDay(new Date()))}>
              Today
            </Button>
            <div className="flex items-center">
              <Button variant="ghost" size="icon" onClick={() => navigate(-1)} aria-label="Previous">
                <ChevronLeft className="size-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => navigate(1)} aria-label="Next">
                <ChevronRight className="size-4" />
              </Button>
            </div>
            <h1 className="ml-1 truncate text-sm font-semibold sm:text-lg">{title}</h1>
          </div>

          <div className="flex items-center gap-2">
            <label className="relative min-w-0 flex-1 sm:w-52 sm:flex-none">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search"
                aria-label="Search calendar"
                className="w-full rounded-lg border border-white/10 bg-black/10 py-2 pl-8 pr-3 text-xs outline-none focus:border-[var(--accent-primary)]"
              />
            </label>
            <div className="flex rounded-lg border border-white/10 bg-black/10 p-1">
              {(["month", "week", "day", "agenda"] as CalendarView[]).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setView(option)}
                  className={`rounded-md px-2 py-1 text-[11px] capitalize transition-colors sm:px-2.5 ${
                    view === option
                      ? "bg-[var(--accent-primary)]/20 text-[var(--accent-primary)]"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-auto">
          {view === "month" && (
            <MonthView
              selectedDate={selectedDate}
              events={filteredEvents}
              onSelectDate={(date) => {
                setSelectedDate(date);
                setView("day");
              }}
              onCreate={(date) => openCreate(date)}
              onEdit={openEdit}
            />
          )}
          {view === "week" && (
            <TimeGridView
              days={Array.from({ length: 7 }, (_, index) => addDays(startOfWeek(selectedDate), index))}
              events={filteredEvents}
              onCreate={openCreate}
              onEdit={openEdit}
            />
          )}
          {view === "day" && (
            <TimeGridView
              days={[selectedDate]}
              events={filteredEvents}
              onCreate={openCreate}
              onEdit={openEdit}
            />
          )}
          {view === "agenda" && (
            <AgendaView
              selectedDate={selectedDate}
              events={filteredEvents}
              onEdit={openEdit}
              onDelete={(event) => {
                if (confirm("Delete this event?")) deleteMut.mutate(event.id);
              }}
            />
          )}
        </div>
      </GlassCard>

      {showForm && (
        <EventFormDialog
          key={editing?.id ?? `new-${defaultStart}`}
          onClose={() => {
            setShowForm(false);
            setEditing(null);
            setDefaultStart(null);
            setDefaultEnd(null);
          }}
          initial={editing}
          defaultStart={defaultStart}
          defaultEnd={defaultEnd}
        />
      )}
    </div>
  );
}

function MonthView({
  selectedDate,
  events,
  onSelectDate,
  onCreate,
  onEdit,
}: {
  selectedDate: Date;
  events: CalendarEvent[];
  onSelectDate: (date: Date) => void;
  onCreate: (date: Date) => void;
  onEdit: (event: CalendarEvent) => void;
}) {
  const monthStart = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
  const gridStart = startOfWeek(monthStart);
  const days = Array.from({ length: 42 }, (_, index) => addDays(gridStart, index));
  const today = startOfDay(new Date());

  return (
    <div className="min-w-[700px]">
      <div className="grid grid-cols-7 border-b border-white/10">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
          <div key={day} className="px-2 py-2 text-center text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            {day}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days.map((day) => {
          const dayEvents = events
            .filter((event) => eventOnDay(event, day))
            .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
          const outsideMonth = day.getMonth() !== selectedDate.getMonth();
          return (
            <button
              key={day.toISOString()}
              type="button"
              onDoubleClick={() => onCreate(day)}
              onClick={() => onSelectDate(day)}
              className={`group min-h-28 border-b border-r border-white/5 p-1.5 text-left align-top transition-colors hover:bg-white/[0.025] sm:min-h-32 ${
                outsideMonth ? "bg-black/[0.03] text-muted-foreground/60" : ""
              }`}
            >
              <div
                className={`mb-1 flex size-7 items-center justify-center rounded-full text-xs ${
                  sameDay(day, today)
                    ? "bg-[var(--accent-primary)] font-semibold text-black"
                    : "text-muted-foreground"
                }`}
              >
                {day.getDate()}
              </div>
              <div className="space-y-1">
                {dayEvents.slice(0, 3).map((event) => (
                  <span
                    key={event.id}
                    role="button"
                    tabIndex={0}
                    onClick={(click) => {
                      click.stopPropagation();
                      onEdit(event);
                    }}
                    onKeyDown={(key) => {
                      if (key.key === "Enter" || key.key === " ") onEdit(event);
                    }}
                    className="block truncate rounded-md border border-[var(--accent-primary)]/15 bg-[var(--accent-primary)]/12 px-1.5 py-1 text-[10px] text-[var(--accent-primary)]"
                  >
                    {!event.all_day &&
                      `${new Date(event.starts_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} `}
                    {event.title}
                  </span>
                ))}
                {dayEvents.length > 3 && (
                  <span className="block px-1 text-[10px] text-muted-foreground">
                    +{dayEvents.length - 3} more
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function TimeGridView({
  days,
  events,
  onCreate,
  onEdit,
}: {
  days: Date[];
  events: CalendarEvent[];
  onCreate: (date: Date, hour?: number) => void;
  onEdit: (event: CalendarEvent) => void;
}) {
  const hours = Array.from({ length: 14 }, (_, index) => index + 7);
  const today = startOfDay(new Date());
  const allDayEvents = events.filter(
    (event) => event.all_day && days.some((day) => eventOnDay(event, day))
  );

  return (
    <div className={`min-w-[${days.length === 1 ? "640px" : "980px"}]`}>
      <div className="sticky top-0 z-20 grid border-b border-white/10 bg-[var(--card)]" style={{ gridTemplateColumns: `64px repeat(${days.length}, minmax(120px, 1fr))` }}>
        <div />
        {days.map((day) => (
          <button
            key={day.toISOString()}
            type="button"
            onClick={() => onCreate(day)}
            className="border-l border-white/5 px-2 py-2 text-center"
          >
            <span className="block text-[10px] uppercase text-muted-foreground">
              {day.toLocaleDateString([], { weekday: "short" })}
            </span>
            <span className={`mx-auto mt-1 flex size-7 items-center justify-center rounded-full text-xs ${
              sameDay(day, today) ? "bg-[var(--accent-primary)] font-semibold text-black" : ""
            }`}>
              {day.getDate()}
            </span>
          </button>
        ))}
      </div>

      {allDayEvents.length > 0 && (
        <div className="grid border-b border-white/10" style={{ gridTemplateColumns: `64px repeat(${days.length}, minmax(120px, 1fr))` }}>
          <div className="px-2 py-2 text-right text-[9px] text-muted-foreground">All day</div>
          {days.map((day) => (
            <div key={day.toISOString()} className="min-h-9 border-l border-white/5 p-1">
              {allDayEvents.filter((event) => eventOnDay(event, day)).map((event) => (
                <button
                  key={event.id}
                  type="button"
                  onClick={() => onEdit(event)}
                  className="mb-1 block w-full truncate rounded-md bg-[var(--accent-primary)]/15 px-2 py-1 text-left text-[10px] text-[var(--accent-primary)]"
                >
                  {event.title}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}

      <div className="grid" style={{ gridTemplateColumns: `64px repeat(${days.length}, minmax(120px, 1fr))` }}>
        {hours.map((hour) => (
          <div key={hour} className="contents">
            <div className="h-16 border-b border-r border-white/5 pr-2 pt-1 text-right text-[9px] text-muted-foreground">
              {new Date(2026, 0, 1, hour).toLocaleTimeString([], { hour: "numeric" })}
            </div>
            {days.map((day) => {
              const timedEvents = events.filter((event) =>
                !event.all_day &&
                eventOnDay(event, day) &&
                new Date(event.starts_at).getHours() === hour
              );
              return (
                <div
                  key={`${day.toISOString()}-${hour}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => onCreate(day, hour)}
                  onKeyDown={(key) => {
                    if (key.key === "Enter" || key.key === " ") onCreate(day, hour);
                  }}
                  className="relative h-16 cursor-pointer border-b border-l border-white/5 p-1 hover:bg-white/[0.025]"
                >
                  {timedEvents.map((event) => (
                    <button
                      key={event.id}
                      type="button"
                      onClick={(click) => {
                        click.stopPropagation();
                        onEdit(event);
                      }}
                      className="absolute inset-x-1 top-1 z-10 block overflow-hidden rounded-md border border-[var(--accent-primary)]/20 bg-[var(--accent-primary)]/15 px-1.5 py-1 text-left text-[10px] leading-tight text-[var(--accent-primary)]"
                    >
                      <span className="block truncate font-medium">{event.title}</span>
                      <span className="block truncate opacity-75">
                        {new Date(event.starts_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                      </span>
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function AgendaView({
  selectedDate,
  events,
  onEdit,
  onDelete,
}: {
  selectedDate: Date;
  events: CalendarEvent[];
  onEdit: (event: CalendarEvent) => void;
  onDelete: (event: CalendarEvent) => void;
}) {
  const upcoming = events
    .filter((event) => new Date(event.ends_at).getTime() >= selectedDate.getTime())
    .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
  const grouped = new Map<string, CalendarEvent[]>();
  upcoming.forEach((event) => {
    const date = startOfDay(new Date(event.starts_at)).toISOString();
    grouped.set(date, [...(grouped.get(date) ?? []), event]);
  });

  if (grouped.size === 0) {
    return (
      <div className="px-6 py-16 text-center">
        <p className="text-sm font-medium">Nothing scheduled</p>
        <p className="mt-1 text-xs text-muted-foreground">Your upcoming schedule is clear.</p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-white/5">
      {Array.from(grouped.entries()).map(([dateKey, dayEvents]) => (
        <section key={dateKey} className="grid gap-3 p-4 sm:grid-cols-[180px_1fr] sm:p-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {formatAgendaDate(new Date(dateKey))}
          </h2>
          <div className="space-y-2">
            {dayEvents.map((event) => (
              <div
                key={event.id}
                className="group flex items-start gap-3 rounded-xl border border-white/5 bg-black/10 p-3"
              >
                <div className="min-w-0 flex-1">
                  <button type="button" onClick={() => onEdit(event)} className="text-left">
                    <p className="text-sm font-medium hover:text-[var(--accent-primary)]">{event.title}</p>
                  </button>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock3 className="size-3" />
                      {event.all_day
                        ? "All day"
                        : `${new Date(event.starts_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} – ${new Date(event.ends_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`}
                    </span>
                    {event.location && (
                      <span className="flex items-center gap-1">
                        <MapPin className="size-3" />
                        {event.location}
                      </span>
                    )}
                  </div>
                  {event.description && (
                    <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{event.description}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onDelete(event)}
                  className="text-[11px] text-muted-foreground opacity-100 hover:text-destructive sm:opacity-0 sm:group-hover:opacity-100"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function EventFormDialog({
  onClose,
  initial,
  defaultStart,
  defaultEnd,
}: {
  onClose: () => void;
  initial: CalendarEvent | null;
  defaultStart: string | null;
  defaultEnd: string | null;
}) {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [location, setLocation] = useState(initial?.location ?? "");
  const [startsAt, setStartsAt] = useState(
    toLocalInput(initial?.starts_at ?? defaultStart)
  );
  const [endsAt, setEndsAt] = useState(
    toLocalInput(initial?.ends_at ?? defaultEnd)
  );
  const [allDay, setAllDay] = useState(initial?.all_day ?? false);

  const createMut = useMutation({
    mutationFn: createEvent,
    onSuccess: (result) => {
      if (result.error) return setError(result.error);
      qc.invalidateQueries({ queryKey: ["events"] });
      onClose();
    },
  });

  const updateMut = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Parameters<typeof updateEvent>[1] }) =>
      updateEvent(id, input),
    onSuccess: (result) => {
      if (result.error) return setError(result.error);
      qc.invalidateQueries({ queryKey: ["events"] });
      onClose();
    },
  });

  const submitting = createMut.isPending || updateMut.isPending;

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (!startsAt || !endsAt) return setError("Start and end times are required.");
    const start = new Date(startsAt);
    const end = new Date(endsAt);
    if (end <= start) return setError("End time must be after start time.");

    const input = {
      title: title.trim(),
      description: description.trim() || null,
      location: location.trim() || null,
      starts_at: start.toISOString(),
      ends_at: end.toISOString(),
      all_day: allDay,
    };
    if (initial) updateMut.mutate({ id: initial.id, input });
    else createMut.mutate(input);
  }

  return (
    <Modal open onClose={onClose} title={initial ? "Edit event" : "Create event"} size="wide">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p role="alert" className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        )}
        <input
          required
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Event title"
          aria-label="Event title"
          className="w-full border-b border-white/10 bg-transparent px-1 py-3 text-lg font-medium outline-none focus:border-[var(--accent-primary)]"
        />
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={3}
          placeholder="Description"
          aria-label="Event description"
          className="w-full rounded-lg border border-white/10 bg-black/10 px-3 py-2 text-sm outline-none focus:border-[var(--accent-primary)]"
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-medium">
            Starts
            <input
              type="datetime-local"
              required
              value={startsAt}
              onChange={(event) => setStartsAt(event.target.value)}
              className="mt-1 w-full rounded-lg border border-white/10 bg-background px-3 py-2 text-sm"
            />
          </label>
          <label className="text-xs font-medium">
            Ends
            <input
              type="datetime-local"
              required
              value={endsAt}
              onChange={(event) => setEndsAt(event.target.value)}
              className="mt-1 w-full rounded-lg border border-white/10 bg-background px-3 py-2 text-sm"
            />
          </label>
        </div>
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={allDay}
            onChange={(event) => setAllDay(event.target.checked)}
            className="size-4 accent-[var(--accent-primary)]"
          />
          All day
        </label>
        <label className="block text-xs font-medium">
          Location
          <input
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            placeholder="Add location"
            className="mt-1 w-full rounded-lg border border-white/10 bg-background px-3 py-2 text-sm"
          />
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? "Saving..." : "Save"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
