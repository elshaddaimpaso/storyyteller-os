"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getProjectDetail,
  toggleMilestone,
  deleteMilestone,
  deleteProject,
} from "@/lib/queries/projects";
import type {
  Project,
  Milestone,
  ProjectStatus,
} from "@/lib/schemas/projects";
import type { Task } from "@/lib/schemas/productivity";
import { Button } from "@/components/ui/button";
import { ProjectFormDialog } from "../project-form-dialog";
import { MilestoneFormDialog } from "./milestone-form-dialog";

const statusLabel: Record<ProjectStatus, string> = {
  active: "Active",
  on_hold: "On hold",
  completed: "Completed",
  archived: "Archived",
};

export function ProjectDetailClient({
  project: initialProject,
  milestones: initialMilestones,
  tasks: initialTasks,
}: {
  project: Project;
  milestones: Milestone[];
  tasks: Task[];
}) {
  const router = useRouter();
  const qc = useQueryClient();
  const [showEdit, setShowEdit] = useState(false);
  const [milestoneForm, setMilestoneForm] = useState<{
    open: boolean;
    editing: Milestone | null;
  }>({ open: false, editing: null });

  const { data } = useQuery({
    queryKey: ["project-detail", initialProject.id],
    queryFn: () => getProjectDetail(initialProject.id),
    initialData: {
      project: initialProject,
      milestones: initialMilestones,
      tasks: initialTasks,
    },
  });

  const project = data.project ?? initialProject;
  const milestones = data.milestones;
  const tasks = data.tasks;

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["project-detail", project.id] });
    qc.invalidateQueries({ queryKey: ["projects-with-stats"] });
    router.refresh();
  };

  const toggleMut = useMutation({
    mutationFn: ({ id, done }: { id: string; done: boolean }) =>
      toggleMilestone(id, done),
    onSuccess: invalidate,
  });
  const deleteMilestoneMut = useMutation({
    mutationFn: deleteMilestone,
    onSuccess: invalidate,
  });
  const deleteProjectMut = useMutation({
    mutationFn: () => deleteProject(project.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects-with-stats"] });
      router.push("/projects");
    },
  });

  const milestonesDone = milestones.filter((m) => m.completed_at).length;
  const tasksDone = tasks.filter((t) => t.status === "done").length;

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-6 py-10">
      <div>
        <Link
          href="/projects"
          className="text-xs text-muted-foreground underline-offset-2 hover:underline"
        >
          ← All projects
        </Link>
        <div className="mt-2 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight">
              {project.name}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="rounded-full border px-2 py-0.5 uppercase">
                {statusLabel[project.status]}
              </span>
              {project.start_date && (
                <span>
                  Start{" "}
                  {new Date(
                    project.start_date + "T00:00:00"
                  ).toLocaleDateString()}
                </span>
              )}
              {project.target_date && (
                <>
                  <span>·</span>
                  <span>
                    Target{" "}
                    {new Date(
                      project.target_date + "T00:00:00"
                    ).toLocaleDateString()}
                  </span>
                </>
              )}
            </div>
            {project.objective && (
              <p className="mt-2 text-sm">{project.objective}</p>
            )}
            {project.description && (
              <p className="mt-1 text-sm text-muted-foreground">
                {project.description}
              </p>
            )}
          </div>
          <div className="flex shrink-0 gap-2">
            <Button variant="outline" onClick={() => setShowEdit(true)}>
              Edit
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                if (confirm(`Delete project "${project.name}"?`))
                  deleteProjectMut.mutate();
              }}
            >
              Delete
            </Button>
          </div>
        </div>
      </div>

      {/* Milestones */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold">Milestones</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {milestonesDone} of {milestones.length} complete
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setMilestoneForm({ open: true, editing: null })}
          >
            New milestone
          </Button>
        </div>

        {milestones.length === 0 ? (
          <p className="rounded-md border bg-muted/40 p-4 text-xs text-muted-foreground">
            No milestones yet. Break the project into checkpoints.
          </p>
        ) : (
          <ul className="divide-y rounded-lg border bg-card">
            {milestones.map((m) => {
              const done = !!m.completed_at;
              const overdue =
                !done &&
                m.due_on &&
                new Date(m.due_on + "T00:00:00").getTime() <
                  new Date().setHours(0, 0, 0, 0);
              return (
                <li key={m.id} className="flex items-start gap-3 p-3">
                  <input
                    type="checkbox"
                    checked={done}
                    onChange={(e) =>
                      toggleMut.mutate({ id: m.id, done: e.target.checked })
                    }
                    className="mt-1 size-4"
                    aria-label="Toggle milestone"
                  />
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-sm font-medium ${
                        done ? "line-through text-muted-foreground" : ""
                      }`}
                    >
                      {m.title}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      {m.due_on && (
                        <span className={overdue ? "text-destructive" : ""}>
                          Due{" "}
                          {new Date(
                            m.due_on + "T00:00:00"
                          ).toLocaleDateString()}
                          {overdue && " (overdue)"}
                        </span>
                      )}
                      {!m.due_on && <span>No due date</span>}
                    </div>
                    {m.description && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {m.description}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-2 text-xs">
                    <button
                      onClick={() =>
                        setMilestoneForm({ open: true, editing: m })
                      }
                      className="text-muted-foreground hover:text-foreground"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Delete milestone "${m.title}"?`))
                          deleteMilestoneMut.mutate(m.id);
                      }}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Related tasks */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold">Tasks</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {tasksDone} of {tasks.length} complete
            </p>
          </div>
          <Link
            href={`/tasks?project=${project.id}`}
            className="text-xs text-muted-foreground underline-offset-2 hover:underline"
          >
            Manage in tasks →
          </Link>
        </div>
        {tasks.length === 0 ? (
          <p className="rounded-md border bg-muted/40 p-4 text-xs text-muted-foreground">
            No tasks assigned to this project yet. Create one in Tasks and pick
            this project.
          </p>
        ) : (
          <ul className="divide-y rounded-lg border bg-card">
            {tasks.map((t) => (
              <li key={t.id} className="flex items-start gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <div
                    className={`text-sm font-medium ${
                      t.status === "done"
                        ? "line-through text-muted-foreground"
                        : ""
                    }`}
                  >
                    {t.title}
                  </div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {t.status.replace("_", " ")} · {t.priority}
                    {t.due_at &&
                      ` · due ${new Date(t.due_at).toLocaleDateString()}`}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {showEdit && (
        <ProjectFormDialog
          key={`edit-${project.id}`}
          initial={project}
          userId={project.user_id}
          onClose={() => setShowEdit(false)}
        />
      )}
      {milestoneForm.open && (
        <MilestoneFormDialog
          key={milestoneForm.editing?.id ?? "new-milestone"}
          projectId={project.id}
          initial={milestoneForm.editing}
          onClose={() => setMilestoneForm({ open: false, editing: null })}
        />
      )}
    </div>
  );
}