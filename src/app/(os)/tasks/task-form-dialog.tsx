"use client";

import { useState } from "react";
import { createTask, updateTask } from "@/lib/local-db/task-repository";
import type { LocalTask } from "@/lib/local-db/db";
import type {
  Project,
  TaskStatus,
  TaskPriority,
  TaskRecurrence,
} from "@/lib/schemas/productivity";
import { Modal } from "@/components/desktop/dialog";
import { Button } from "@/components/ui/button";

function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function TaskFormDialog({
  userId,
  onClose,
  initial,
  projects,
  tasks,
}: {
  userId: string;
  onClose: () => void;
  initial: LocalTask | null;
  projects: Project[];
  tasks: LocalTask[];
}) {
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [status, setStatus] = useState<TaskStatus>(initial?.status ?? "todo");
  const [priority, setPriority] = useState<TaskPriority>(
    initial?.priority ?? "medium"
  );
  const [dueAt, setDueAt] = useState(toLocalInput(initial?.due_at ?? null));
  const [scheduledStart, setScheduledStart] = useState(toLocalInput(initial?.scheduled_start ?? null));
  const [scheduledEnd, setScheduledEnd] = useState(toLocalInput(initial?.scheduled_end ?? null));
  const [estimatedMinutes, setEstimatedMinutes] = useState(initial?.estimated_minutes ? String(initial.estimated_minutes) : "");
  const [projectId, setProjectId] = useState(initial?.project_id ?? "");
  const [parentTaskId, setParentTaskId] = useState(initial?.parent_task_id ?? "");
  const [recurrenceRule, setRecurrenceRule] = useState<TaskRecurrence>(
    initial?.recurrence_rule ?? "none"
  );
  const [recurrenceEndAt, setRecurrenceEndAt] = useState(
    toLocalInput(initial?.recurrence_end_at ?? null)
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    
    const input = {
      title: title.trim(),
      description: description.trim() || null,
      status,
      priority,
      due_at: dueAt ? new Date(dueAt).toISOString() : null,
      project_id: projectId || null,
      parent_task_id: parentTaskId || null,
      scheduled_start: scheduledStart ? new Date(scheduledStart).toISOString() : null,
      scheduled_end: scheduledEnd ? new Date(scheduledEnd).toISOString() : null,
      estimated_minutes: estimatedMinutes ? Number(estimatedMinutes) : null,
      recurrence_rule: recurrenceRule,
      recurrence_end_at: recurrenceEndAt
        ? new Date(recurrenceEndAt).toISOString()
        : null,
    };

    try {
      if (initial) {
        await updateTask(userId, initial.id, input);
      } else {
        await createTask(userId, input);
      }
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save task");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={initial ? "Edit task" : "New task"}>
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
            rows={3}
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            >
              <option value="todo">To do</option>
              <option value="in_progress">In progress</option>
              <option value="done">Done</option>
              <option value="archived">Archived</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium">Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
        </div>
        <div>
          <label className="text-xs font-medium">Due</label>
          <input
            type="datetime-local"
            value={dueAt}
            onChange={(e) => setDueAt(e.target.value)}
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium">Scheduled start</label>
            <input
              type="datetime-local"
              value={scheduledStart}
              onChange={(event) => setScheduledStart(event.target.value)}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium">Scheduled end</label>
            <input
              type="datetime-local"
              value={scheduledEnd}
              onChange={(event) => setScheduledEnd(event.target.value)}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="text-xs font-medium">Estimated minutes</label>
          <input
            type="number"
            min="1"
            value={estimatedMinutes}
            onChange={(event) => setEstimatedMinutes(event.target.value)}
            placeholder="Example: 45"
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium">Repeats</label>
            <select
              value={recurrenceRule}
              onChange={(event) =>
                setRecurrenceRule(event.target.value as TaskRecurrence)
              }
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            >
              <option value="none">Does not repeat</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
          {recurrenceRule !== "none" && (
            <div>
              <label className="text-xs font-medium">Repeat until</label>
              <input
                type="datetime-local"
                value={recurrenceEndAt}
                onChange={(event) => setRecurrenceEndAt(event.target.value)}
                className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>
          )}
        </div>
        {projects.length > 0 && (
          <div>
            <label className="text-xs font-medium">Project</label>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            >
              <option value="">None</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        )}
        {tasks.filter((task) => task.id !== initial?.id && task.status !== "archived").length > 0 && (
          <div>
            <label className="text-xs font-medium">Parent task (subtask)</label>
            <select
              value={parentTaskId}
              onChange={(event) => setParentTaskId(event.target.value)}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            >
              <option value="">No parent</option>
              {tasks
                .filter((task) => task.id !== initial?.id && task.status !== "archived")
                .map((task) => (
                  <option key={task.id} value={task.id}>{task.title}</option>
                ))}
            </select>
          </div>
        )}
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