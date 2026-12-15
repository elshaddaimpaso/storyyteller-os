"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/local-db/db";
import type { Milestone } from "@/lib/schemas/projects";
import { Button } from "@/components/ui/button";
import { ProjectFormDialog } from "../project-form-dialog";
import { MilestoneFormDialog } from "./milestone-form-dialog";

export function ProjectDetailClient() {
  const searchParams = useSearchParams();
  const projectId = searchParams.get("id");
  const [showEdit, setShowEdit] = useState(false);
  const [milestoneForm, setMilestoneForm] = useState<{ open: boolean; editing: Milestone | null }>({ open: false, editing: null });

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

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-6 py-10">
      <Link href="/projects" className="text-xs text-muted-foreground hover:underline">← All projects</Link>
      
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{project.name}</h1>
          {project.objective && <p className="mt-1 text-sm text-muted-foreground">{project.objective}</p>}
        </div>
        <Button variant="outline" onClick={() => setShowEdit(true)}>Edit</Button>
      </div>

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
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Milestones</h2>
          <Button size="sm" variant="outline" onClick={() => setMilestoneForm({ open: true, editing: null })}>New milestone</Button>
        </div>
        {milestones?.length === 0 ? (
          <p className="rounded-md border bg-muted/40 p-4 text-xs text-muted-foreground">No milestones yet.</p>
        ) : (
          <ul className="divide-y rounded-lg border bg-card">
            {milestones?.map((m) => (
              <li key={m.id} className="flex items-start gap-3 p-3">
                <input type="checkbox" checked={!!m.completed_at} onChange={async (e) => {
                  await db.project_milestones.update(m.id, { completed_at: e.target.checked ? new Date().toISOString() : null, _sync_status: "pending" });
                  await db.sync_queue.add({ type: "UPDATE", table: "project_milestones", payload: { id: m.id, completed_at: e.target.checked ? new Date().toISOString() : null }, timestamp: Date.now() });
                }} className="mt-1 size-4" />
                <div className="min-w-0 flex-1">
                  <div className={`text-sm font-medium ${m.completed_at ? "line-through text-muted-foreground" : ""}`}>{m.title}</div>
                  {m.due_on && <div className="mt-0.5 text-xs text-muted-foreground">Due {new Date(m.due_on).toLocaleDateString()}</div>}
                </div>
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