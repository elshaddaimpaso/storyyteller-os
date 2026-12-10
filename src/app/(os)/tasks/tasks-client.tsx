"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchTasks,
  toggleTaskComplete,
  deleteTask,
} from "@/lib/queries/tasks";
import type { Task, Project, TaskStatus } from "@/lib/schemas/productivity";
import { Button } from "@/components/ui/button";
import { TaskFormDialog } from "./task-form-dialog";

const statusLabels: Record<TaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  done: "Done",
  archived: "Archived",
};

const priorityClass: Record<Task["priority"], string> = {
  low: "text-muted-foreground",
  medium: "text-foreground",
  high: "text-orange-600",
  urgent: "text-red-600 font-medium",
};

export function TasksClient({
  initialTasks,
  projects,
}: {
  initialTasks: Task[];
  projects: Project[];
}) {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [filter, setFilter] = useState<"all" | TaskStatus>("all");

  const { data: tasks = initialTasks } = useQuery({
    queryKey: ["tasks"],
    queryFn: fetchTasks,
    initialData: initialTasks,
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["tasks"] });

  const toggleMut = useMutation({
    mutationFn: ({ id, completed }: { id: string; completed: boolean }) =>
      toggleTaskComplete(id, completed),
    onSuccess: invalidate,
  });

  const deleteMut = useMutation({
    mutationFn: deleteTask,
    onSuccess: invalidate,
  });

  const filtered =
    filter === "all" ? tasks : tasks.filter((t) => t.status === filter);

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
            className={`rounded-md border px-2 py-1 ${
              filter === s
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:bg-accent/50"
            }`}
          >
            {s === "all" ? "All" : statusLabels[s]}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-md border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
          No tasks yet. Create your first one.
        </p>
      ) : (
        <ul className="divide-y rounded-lg border bg-card">
          {filtered.map((task) => (
            <li key={task.id} className="flex items-start gap-3 p-3">
              <input
                type="checkbox"
                checked={task.status === "done"}
                onChange={(e) =>
                  toggleMut.mutate({ id: task.id, completed: e.target.checked })
                }
                className="mt-1 size-4"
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
                  <span className={priorityClass[task.priority]}>
                    {task.priority}
                  </span>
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
                    if (confirm("Delete this task?")) deleteMut.mutate(task.id);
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