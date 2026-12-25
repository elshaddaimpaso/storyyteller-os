"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { db, type LocalTask } from "@/lib/local-db/db";
import { deleteTask, restoreTask, toggleTaskComplete, updateTask } from "@/lib/local-db/task-repository";
import { syncNow } from "@/lib/local-db/sync";
import type { Project, TaskStatus } from "@/lib/schemas/productivity";
import { Button } from "@/components/ui/button";
import { PriorityBadge } from "@/components/ui/priority-badge";
import { TaskFormDialog } from "./task-form-dialog";
import { Search, RotateCcw } from "lucide-react";

const statusLabels: Record<TaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  done: "Done",
  archived: "Archived",
};

export function TasksClient({
  userId,
  projects,
  isNew = false,
  selectedTaskId,
}: {
  userId: string;
  projects: Project[];
  isNew?: boolean;
  selectedTaskId?: string;
}) {
  const [showForm, setShowForm] = useState(isNew);
  const [editing, setEditing] = useState<LocalTask | null>(null);
  const [filter, setFilter] = useState<"all" | TaskStatus>("all");
  const [smartView, setSmartView] = useState<"inbox" | "today" | "upcoming" | "overdue" | "all">("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"due" | "priority" | "status" | "title">("due");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [undoMessage, setUndoMessage] = useState<string | null>(null);
  const [undoAction, setUndoAction] = useState<(() => void) | null>(null);
  const [layout, setLayout] = useState<"list" | "board">("list");

  useEffect(() => {
    syncNow(userId).catch(console.error);
    const handleOnline = () => syncNow(userId).catch(console.error);
    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
  }, [userId]);
  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      if (event.key.toLowerCase() === "n") {
        event.preventDefault();
        setEditing(null);
        setShowForm(true);
      }
      if (event.key === "/") {
        event.preventDefault();
        document.getElementById("task-search")?.focus();
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const tasks = useLiveQuery(
    () => db.tasks.where("user_id").equals(userId).filter(t => t._sync_status !== "deleted").toArray(),
    [userId],
    []
  );

  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endToday = new Date(startToday);
  endToday.setDate(endToday.getDate() + 1);
  const isToday = (task: LocalTask) =>
    !!task.due_at &&
    new Date(task.due_at) >= startToday &&
    new Date(task.due_at) < endToday;
  const isOverdue = (task: LocalTask) =>
    !!task.due_at &&
    new Date(task.due_at) < now &&
    task.status !== "done" &&
    task.status !== "archived";

  let filtered = filter === "all" ? tasks : tasks.filter((task) => task.status === filter);
  if (smartView === "inbox") filtered = filtered.filter((task) => !task.project_id && !task.due_at);
  if (smartView === "today") filtered = filtered.filter(isToday);
  if (smartView === "upcoming") filtered = filtered.filter((task) => task.due_at && new Date(task.due_at) >= endToday);
  if (smartView === "overdue") filtered = filtered.filter(isOverdue);
  if (query.trim()) {
    const needle = query.trim().toLowerCase();
    filtered = filtered.filter((task) =>
      task.title.toLowerCase().includes(needle) ||
      task.description?.toLowerCase().includes(needle)
    );
  }
  const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };
  const statusOrder = { todo: 0, in_progress: 1, done: 2, archived: 3 };
  filtered = [...filtered].sort((a, b) => {
    if (sort === "priority") return priorityOrder[a.priority] - priorityOrder[b.priority];
    if (sort === "status") return statusOrder[a.status] - statusOrder[b.status];
    if (sort === "title") return a.title.localeCompare(b.title);
    if (!a.due_at && !b.due_at) return 0;
    if (!a.due_at) return 1;
    if (!b.due_at) return -1;
    return new Date(a.due_at).getTime() - new Date(b.due_at).getTime();
  });
  const projectsById = new Map(projects.map((project) => [project.id, project]));

  useEffect(() => {
    if (!selectedTaskId) return;
    const frame = window.requestAnimationFrame(() => {
      const taskElement = document.getElementById(`task-${selectedTaskId}`);
      taskElement?.scrollIntoView({ behavior: "smooth", block: "center" });
      taskElement?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [selectedTaskId, filtered.length]);

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-6 py-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Tasks</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {filtered.length} task{filtered.length === 1 ? "" : "s"}
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
        >
          New task
        </Button>
      </div>

      <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
        <div className="flex gap-1 overflow-x-auto rounded-xl border bg-card p-1">
          {(["all", "inbox", "today", "upcoming", "overdue"] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setSmartView(value)}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs capitalize ${smartView === value ? "bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]" : "text-muted-foreground hover:bg-accent"}`}
            >
              {value}
            </button>
          ))}
        </div>
        <select value={sort} onChange={(event) => setSort(event.target.value as typeof sort)} className="rounded-xl border bg-card px-3 py-2 text-xs" aria-label="Sort tasks">
          <option value="due">Sort: Due date</option>
          <option value="priority">Sort: Priority</option>
          <option value="status">Sort: Status</option>
          <option value="title">Sort: Title</option>
        </select>
      </div>

      <div className="flex items-center justify-between gap-2">
        <label className="relative block min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            id="task-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tasks..."
            className="w-full rounded-xl border bg-card py-2.5 pl-9 pr-3 text-sm"
          />
        </label>
        <div className="flex rounded-xl border bg-card p-1">
          {(["list", "board"] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setLayout(option)}
              className={`rounded-lg px-3 py-1.5 text-xs capitalize ${layout === option ? "bg-accent text-foreground" : "text-muted-foreground"}`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--accent-primary)]/20 bg-[var(--accent-primary)]/5 p-2">
          <span className="px-2 text-xs text-muted-foreground">{selected.size} selected</span>
          <Button size="sm" variant="outline" onClick={async () => {
            const ids = Array.from(selected);
            await Promise.all(ids.map((id) => toggleTaskComplete(userId, id, true)));
            setSelected(new Set());
            setUndoMessage("Tasks completed");
            setUndoAction(() => () => { void Promise.all(ids.map((id) => toggleTaskComplete(userId, id, false))); });
          }}>Complete</Button>
          <Button size="sm" variant="outline" onClick={async () => {
            const ids = Array.from(selected);
            await Promise.all(ids.map(async (id) => {
              const task = tasks.find((item) => item.id === id);
              if (!task) return;
              await updateTask(userId, id, { title: task.title, description: task.description, status: "archived", priority: task.priority, due_at: task.due_at, scheduled_start: task.scheduled_start, scheduled_end: task.scheduled_end, estimated_minutes: task.estimated_minutes, project_id: task.project_id, recurrence_rule: task.recurrence_rule, recurrence_end_at: task.recurrence_end_at });
            }));
            setSelected(new Set());
            setUndoMessage("Tasks archived");
          }}>Archive</Button>
          <Button size="sm" variant="outline" className="text-destructive" onClick={async () => {
            if (!confirm(`Delete ${selected.size} selected task${selected.size === 1 ? "" : "s"}?`)) return;
            const ids = Array.from(selected);
            await Promise.all(ids.map((id) => deleteTask(userId, id)));
            setSelected(new Set());
            setUndoMessage("Tasks deleted");
            setUndoAction(() => () => { void Promise.all(ids.map((id) => restoreTask(userId, id))); });
          }}>Delete</Button>
          <Button size="sm" variant="outline" onClick={() => setSelected(new Set())}>Clear</Button>
        </div>
      )}

      <section className="grid grid-cols-3 gap-2">
        <div className="rounded-xl border bg-card p-3"><p className="text-[10px] uppercase tracking-wider text-muted-foreground">Today</p><p className="mt-1 text-lg font-semibold">{tasks.filter(isToday).length}</p></div>
        <div className="rounded-xl border bg-card p-3"><p className="text-[10px] uppercase tracking-wider text-destructive">Overdue</p><p className="mt-1 text-lg font-semibold">{tasks.filter(isOverdue).length}</p></div>
        <div className="rounded-xl border bg-card p-3"><p className="text-[10px] uppercase tracking-wider text-muted-foreground">Done</p><p className="mt-1 text-lg font-semibold">{tasks.filter((task) => task.status === "done").length}</p></div>
      </section>

      {undoMessage && (
          <div className="fixed bottom-24 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-xl border bg-background px-4 py-3 text-xs shadow-xl md:bottom-6">
            <span>{undoMessage}</span>
            {undoAction && (
              <button
                type="button"
                className="flex items-center gap-1 font-medium text-[var(--accent-primary)]"
                onClick={() => {
                  undoAction();
                  setUndoMessage(null);
                  setUndoAction(null);
                }}
              >
                <RotateCcw className="size-3.5" /> Undo
              </button>
            )}
          </div>
        )}

      <div className="flex flex-wrap gap-1 text-xs">
        {(["all", "todo", "in_progress", "done", "archived"] as const).map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`rounded-md border px-2 py-1 transition-colors ${
              filter === s
                ? "bg-accent text-foreground"
                : "text-muted-foreground hover:bg-accent/50"
            }`}
          >
            {s === "all" ? "All" : statusLabels[s]}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-xl border bg-muted/40 p-6 text-center text-sm text-muted-foreground shadow-soft">
          No tasks yet. Create your first one.
        </p>
      ) : layout === "board" ? (
        <div className="grid gap-3 overflow-x-auto md:grid-cols-4">
          {(["todo", "in_progress", "done", "archived"] as TaskStatus[]).map((status) => (
            <section
              key={status}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                const taskId = event.dataTransfer.getData("text/task-id");
                const task = tasks.find((item) => item.id === taskId);
                if (!task) return;
                void updateTask(userId, taskId, {
                  title: task.title,
                  description: task.description,
                  status,
                  priority: task.priority,
                  due_at: task.due_at,
                  scheduled_start: task.scheduled_start,
                  scheduled_end: task.scheduled_end,
                  estimated_minutes: task.estimated_minutes,
                  project_id: task.project_id,
                  recurrence_rule: task.recurrence_rule,
                  recurrence_end_at: task.recurrence_end_at,
                });
              }}
              className="min-h-48 min-w-64 rounded-xl border bg-card/60 p-3"
            >
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {statusLabels[status]} <span className="ml-1">{filtered.filter((task) => task.status === status).length}</span>
              </h2>
              <div className="space-y-2">
                {filtered.filter((task) => task.status === status).map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    draggable
                    onDragStart={(event) => event.dataTransfer.setData("text/task-id", task.id)}
                    onClick={() => {
                      setEditing(task);
                      setShowForm(true);
                    }}
                    className={`w-full rounded-lg border p-3 text-left text-sm shadow-soft ${isOverdue(task) ? "border-destructive/40" : "border-white/10"}`}
                  >
                    <span className={task.status === "done" ? "line-through text-muted-foreground" : "font-medium"}>
                      {task.title}
                    </span>
                    {task.due_at && (
                      <span className={`mt-2 block text-[10px] ${isOverdue(task) ? "text-destructive" : "text-muted-foreground"}`}>
                        Due {new Date(task.due_at).toLocaleDateString()}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <ul className="divide-y rounded-xl border bg-card shadow-soft">
          {filtered.map((task) => (
            <li
              key={task.id}
              id={`task-${task.id}`}
              tabIndex={-1}
              className={`flex items-start gap-3 p-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${isOverdue(task) ? "border-l-2 border-l-destructive" : ""}`}
            >
              <input
                type="checkbox"
                checked={selected.has(task.id)}
                onChange={(event) =>
                  setSelected((current) => {
                    const next = new Set(current);
                    if (event.target.checked) next.add(task.id);
                    else next.delete(task.id);
                    return next;
                  })
                }
                className="mt-1 size-4 accent-[var(--accent-primary)]"
                aria-label={`Select ${task.title}`}
              />
              <input
                type="checkbox"
                checked={task.status === "done"}
                onChange={(e) => {
                  const completed = e.target.checked;
                  void toggleTaskComplete(userId, task.id, completed);
                  setUndoMessage(completed ? "Task completed" : "Task reopened");
                  setUndoAction(() => () => {
                    void toggleTaskComplete(userId, task.id, !completed);
                  });
                }}
                className="mt-1 size-4 accent-[var(--accent-green)]"
                aria-label="Toggle task completion"
              />
              <div className="min-w-0 flex-1">
                <div
                  className={`text-sm font-medium ${
                    task.status === "done"
                      ? "line-through text-muted-foreground"
                      : ""
                  }`}
                >
                  {task.title}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <PriorityBadge
                    tone={
                      task.priority === "urgent"
                        ? "danger"
                        : task.priority === "high"
                        ? "warning"
                        : "default"
                    }
                  >
                    {task.priority}
                  </PriorityBadge>
                  <span>·</span>
                  <span>{statusLabels[task.status]}</span>
                  {task.due_at && (
                    <>
                      <span>·</span>
                      <span>
                        Due {new Date(task.due_at).toLocaleDateString()}
                      </span>
                    </>
                  )}
                  {task.project_id && (
                    <>
                      <span>·</span>
                      <Link
                        href={`/projects/view?id=${encodeURIComponent(task.project_id)}`}
                        className="hover:text-foreground hover:underline"
                      >
                        {projectsById.get(task.project_id)?.name ?? "Project"}
                      </Link>
                    </>
                  )}
                  {task._sync_status === "pending" && (
                    <>
                      <span>·</span>
                      <span className="text-accent-amber">Syncing...</span>
                    </>
                  )}
                  {tasks.filter((item) => item.parent_task_id === task.id).length > 0 && (
                    <>
                      <span>·</span>
                      <span>
                        {tasks.filter((item) => item.parent_task_id === task.id && item.status === "done").length}/
                        {tasks.filter((item) => item.parent_task_id === task.id).length} subtasks
                      </span>
                    </>
                  )}
                </div>
                {task.description && (
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                    {task.description}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2 text-xs">
                <button
                  onClick={() => {
                    setEditing(task);
                    setShowForm(true);
                  }}
                  className="text-muted-foreground hover:text-foreground"
                >
                  Edit
                </button>
                <button
                  onClick={() => {
                    if (confirm("Delete this task?")) {
                      void deleteTask(userId, task.id);
                      setUndoMessage("Task deleted");
                      setUndoAction(() => () => {
                        void restoreTask(userId, task.id);
                      });
                    }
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

      {showForm && (
        <TaskFormDialog
          key={editing?.id ?? "new"}
          userId={userId}
          onClose={() => {
            setShowForm(false);
            setEditing(null);
          }}
          initial={editing}
          projects={projects}
          tasks={tasks}
        />
      )}
    </div>
  );
}