"use client";

import { useState, useEffect } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, type LocalTask } from "@/lib/local-db/db";
import { deleteTask, toggleTaskComplete } from "@/lib/local-db/task-repository";
import { syncNow } from "@/lib/local-db/sync";
import type { Project, TaskStatus } from "@/lib/schemas/productivity";
import { Button } from "@/components/ui/button";
import { PriorityBadge } from "@/components/ui/priority-badge";
import { TaskFormDialog } from "./task-form-dialog";

const statusLabels: Record<TaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  done: "Done",
  archived: "Archived",
};

export function TasksClient({
  userId,
  projects,
}: {
  userId: string;
  projects: Project[];
}) {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<LocalTask | null>(null);
  const [filter, setFilter] = useState<"all" | TaskStatus>("all");

  // Trigger sync on mount and when coming back online
  useEffect(() => {
    syncNow(userId).catch(console.error);
    const handleOnline = () => syncNow(userId).catch(console.error);
    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
  }, [userId]);

  // Read live from local IndexedDB
  const tasks = useLiveQuery(
    () => db.tasks.where("user_id").equals(userId).filter(t => t._sync_status !== "deleted").toArray(),
    [userId],
    [] // default value while loading
  );

  const filtered = filter === "all" ? tasks : tasks.filter((t) => t.status === filter);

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
      ) : (
        <ul className="divide-y rounded-xl border bg-card shadow-soft">
          {filtered.map((task) => (
            <li key={task.id} className="flex items-start gap-3 p-4">
              <input
                type="checkbox"
                checked={task.status === "done"}
                onChange={(e) =>
                  toggleTaskComplete(userId, task.id, e.target.checked)
                }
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
                  {task._sync_status === "pending" && (
                    <>
                      <span>·</span>
                      <span className="text-accent-amber">Syncing...</span>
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
                    if (confirm("Delete this task?")) deleteTask(userId, task.id);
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
        />
      )}
    </div>
  );
}