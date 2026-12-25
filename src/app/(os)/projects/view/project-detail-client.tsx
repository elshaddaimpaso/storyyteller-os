"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/local-db/db";
import type { Milestone } from "@/lib/schemas/projects";
import { Button } from "@/components/ui/button";
import { reorderMilestones, toggleMilestone } from "@/lib/local-db/projects-repository";
import { ProjectFormDialog } from "../project-form-dialog";
import { MilestoneFormDialog } from "./milestone-form-dialog";

export function ProjectDetailClient() {
  const searchParams = useSearchParams();
  const projectId = searchParams.get("id");
  const [showEdit, setShowEdit] = useState(false);
  const [milestoneView, setMilestoneView] = useState<"list" | "board">("list");
  const [milestoneForm, setMilestoneForm] = useState<{ open: boolean; editing: Milestone | null }>({ open: false, editing: null });
  const [draggedMilestoneId, setDraggedMilestoneId] = useState<string | null>(null);
  const [operationError, setOperationError] = useState<string | null>(null);
  const [today] = useState(() => new Date().toISOString().slice(0, 10));

  const project = useLiveQuery(() => projectId ? db.projects.get(projectId) : undefined, [projectId]);
  const milestones = useLiveQuery(() => projectId ? db.project_milestones.where("project_id").equals(projectId).filter(m => m._sync_status !== "deleted").toArray() : [], [projectId]);
  const projectTasks = useLiveQuery(() =>
    project?.user_id
      ? db.tasks
          .where("user_id")
          .equals(project.user_id)
          .filter((task) => task._sync_status !== "deleted" && task.project_id === projectId)
          .toArray()
      : [],
  [project?.user_id, projectId], []);

  if (!projectId) return <div className="p-10 text-center">No project ID provided.</div>;
  if (!project) return <div className="p-10 text-center">Loading project...</div>;

  const milestoneRows = [...(milestones ?? [])].sort(
    (a, b) => a.order_index - b.order_index || a.created_at.localeCompare(b.created_at)
  );
  const taskRows = projectTasks ?? [];
  const completedTasks = taskRows.filter((task) => task.status === "done").length;
  const completedMilestones = milestoneRows.filter((milestone) => milestone.completed_at).length;
  const overdueMilestones = milestoneRows.filter(
    (milestone) =>
      !milestone.completed_at &&
      milestone.due_on &&
      milestone.due_on < today
  );
  const overdueTarget =
    project.target_date !== null &&
    project.target_date < today &&
    (project.status === "active" || project.status === "on_hold");
  const atRisk =
    (project.status === "active" || project.status === "on_hold") &&
    (overdueMilestones.length > 0 || overdueTarget);
  const hasTrackedDates = !!project.target_date || milestoneRows.some((milestone) => !!milestone.due_on);
  const taskProgress = taskRows.length ? Math.round((completedTasks / taskRows.length) * 100) : 0;
  const projectUserId = project.user_id;
  const currentProjectId = project.id;

  async function handleMilestoneToggle(id: string, done: boolean) {
    setOperationError(null);
    try {
      await toggleMilestone(projectUserId, id, done);
    } catch (error) {
      setOperationError(error instanceof Error ? error.message : "Could not update milestone.");
    }
  }

  async function handleMilestoneDrop(targetId: string) {
    const sourceId = draggedMilestoneId;
    setDraggedMilestoneId(null);
    if (!sourceId || sourceId === targetId) return;
    const reordered = milestoneRows.map((milestone) => milestone.id);
    const sourceIndex = reordered.indexOf(sourceId);
    const targetIndex = reordered.indexOf(targetId);
    if (sourceIndex < 0 || targetIndex < 0) return;
    reordered.splice(sourceIndex, 1);
    reordered.splice(targetIndex, 0, sourceId);
    setOperationError(null);
    try {
      await reorderMilestones(projectUserId, currentProjectId, reordered);
    } catch (error) {
      setOperationError(error instanceof Error ? error.message : "Could not reorder milestones.");
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-6 py-10">
      <Link href="/projects" className="text-xs text-muted-foreground hover:underline">← All projects</Link>
      
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">{project.name}</h1>
          {project.objective && <p className="mt-1 text-sm text-muted-foreground">{project.objective}</p>}
        </div>
        <Button variant="outline" onClick={() => setShowEdit(true)}>Edit</Button>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border bg-card p-3">
          <p className="text-[10px] text-muted-foreground">Milestones</p>
          <p className="mt-1 text-lg font-semibold">{completedMilestones}/{milestoneRows.length}</p>
        </div>
        <div className="rounded-xl border bg-card p-3">
          <p className="text-[10px] text-muted-foreground">Tasks</p>
          <p className="mt-1 text-lg font-semibold">{completedTasks}/{taskRows.length}</p>
        </div>
        <div className="rounded-xl border bg-card p-3">
          <p className="text-[10px] text-muted-foreground">Target date</p>
          <p className="mt-1 text-sm font-semibold">{project.target_date ? new Date(`${project.target_date}T12:00:00`).toLocaleDateString() : "Not set"}</p>
        </div>
        <div className="rounded-xl border bg-card p-3">
          <p className="text-[10px] text-muted-foreground">Project health</p>
          <p className={`mt-1 text-sm font-semibold ${atRisk ? "text-destructive" : hasTrackedDates ? "text-[var(--accent-primary)]" : "text-muted-foreground"}`}>
            {atRisk
              ? "At risk"
              : project.status === "completed"
                ? "Completed"
                : project.status === "archived"
                  ? "Archived"
                  : project.status === "on_hold"
                    ? "On hold"
                    : hasTrackedDates
                      ? "On track"
                      : "Needs dates"}
          </p>
          <p className="mt-1 text-[10px] text-muted-foreground">Based on target and milestone dates</p>
        </div>
      </section>
      {atRisk && (
        <p role="status" className="rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          {overdueMilestones.length > 0
            ? `${overdueMilestones.length} milestone${overdueMilestones.length === 1 ? "" : "s"} overdue.`
            : "The project target date has passed."}
        </p>
      )}
      {operationError && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">{operationError}</p>}

      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold">Linked tasks</h2>
          <Link href="/tasks" className="text-xs text-muted-foreground hover:underline">
            Manage tasks →
          </Link>
        </div>
        {projectTasks?.length === 0 ? (
          <p className="rounded-md border bg-muted/40 p-4 text-xs text-muted-foreground">
            No tasks linked to this project yet.
          </p>
        ) : (
          <ul className="divide-y rounded-lg border bg-card">
            {projectTasks?.map((task) => (
              <li key={task.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                <span className="min-w-0 flex-1 truncate">{task.title}</span>
                <span className="shrink-0 text-xs capitalize text-muted-foreground">
                  {task.status.replace("_", " ")}
                </span>
              </li>
            ))}
          </ul>
        )}
        {taskRows.length > 0 && (
          <div className="mt-3 rounded-lg border bg-card p-3">
            <div className="mb-1 flex justify-between text-[10px] text-muted-foreground">
              <span>Task completion</span><span>{completedTasks}/{taskRows.length} · {taskProgress}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-[var(--accent-primary)]" style={{ width: `${taskProgress}%` }} />
            </div>
          </div>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Milestones</h2>
          <div className="flex gap-2">
            <div className="flex rounded-lg border bg-card p-0.5">
              {(["list", "board"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setMilestoneView(mode)}
                  className={`rounded-md px-2 py-1 text-[10px] capitalize ${milestoneView === mode ? "bg-accent text-foreground" : "text-muted-foreground"}`}
                >
                  {mode}
                </button>
              ))}
            </div>
            <Button size="sm" variant="outline" onClick={() => setMilestoneForm({ open: true, editing: null })}>New milestone</Button>
          </div>
        </div>
        {milestoneRows.length === 0 ? (
          <p className="rounded-md border bg-muted/40 p-4 text-xs text-muted-foreground">No milestones yet.</p>
        ) : milestoneView === "board" ? (
          <div className="grid gap-3 sm:grid-cols-3">
            {(["upcoming", "at-risk", "done"] as const).map((column) => {
              const columnMilestones = milestoneRows.filter((milestone) => {
                if (column === "done") return !!milestone.completed_at;
                if (milestone.completed_at) return false;
                const overdue = milestone.due_on && milestone.due_on < today;
                return column === "at-risk" ? overdue : !overdue;
              });
              return (
                <div key={column} className="min-h-36 rounded-xl border bg-card/50 p-3">
                  <h3 className={`mb-3 text-[10px] font-semibold uppercase tracking-wider ${column === "at-risk" ? "text-destructive" : "text-muted-foreground"}`}>
                    {column === "at-risk" ? "At risk" : column} · {columnMilestones.length}
                  </h3>
                  <ul className="space-y-2">
                    {columnMilestones.map((milestone) => (
                      <li key={milestone.id} className="rounded-lg border bg-card p-3">
                        <div className="flex items-start gap-2">
                          <input
                            type="checkbox"
                            checked={!!milestone.completed_at}
                            onChange={(event) => void handleMilestoneToggle(milestone.id, event.target.checked)}
                            aria-label={`Complete ${milestone.title}`}
                            className="mt-0.5 size-4"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-medium">{milestone.title}</p>
                            {milestone.due_on && <p className="mt-1 text-[10px] text-muted-foreground">Due {new Date(`${milestone.due_on}T12:00:00`).toLocaleDateString()}</p>}
                          </div>
                          <button type="button" onClick={() => setMilestoneForm({ open: true, editing: milestone })} className="ml-auto text-[10px] text-muted-foreground hover:text-foreground">Edit</button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        ) : (
          <ul className="divide-y rounded-lg border bg-card">
            {milestoneRows.map((m) => (
              <li
                key={m.id}
                draggable
                onDragStart={() => setDraggedMilestoneId(m.id)}
                onDragEnd={() => setDraggedMilestoneId(null)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  void handleMilestoneDrop(m.id);
                }}
                className={`flex items-start gap-3 p-3 ${draggedMilestoneId === m.id ? "opacity-50" : ""}`}
              >
              <span aria-hidden="true" className="mt-1 cursor-grab text-muted-foreground">⋮⋮</span>
              <input type="checkbox" checked={!!m.completed_at} onChange={(event) => void handleMilestoneToggle(m.id, event.target.checked)} className="mt-1 size-4" />
                <div className="min-w-0 flex-1">
                  <div className={`text-sm font-medium ${m.completed_at ? "line-through text-muted-foreground" : ""}`}>{m.title}</div>
                {m.due_on && <div className="mt-0.5 text-xs text-muted-foreground">Due {new Date(`${m.due_on}T12:00:00`).toLocaleDateString()}</div>}
                </div>
              <button type="button" onClick={() => setMilestoneForm({ open: true, editing: m })} className="text-xs text-muted-foreground hover:text-foreground">Edit</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {showEdit && <ProjectFormDialog userId={project.user_id} initial={project} onClose={() => setShowEdit(false)} />}
      {milestoneForm.open && <MilestoneFormDialog userId={project.user_id} projectId={project.id} initial={milestoneForm.editing} onClose={() => setMilestoneForm({ open: false, editing: null })} />}
    </div>
  );
}