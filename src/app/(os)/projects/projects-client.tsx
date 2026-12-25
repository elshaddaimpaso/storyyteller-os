"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/local-db/db";
import { deleteProject, updateProject } from "@/lib/local-db/projects-repository";
import { syncNow } from "@/lib/local-db/sync";
import type { ProjectStatus } from "@/lib/schemas/projects";
import { Button } from "@/components/ui/button";
import { ProjectFormDialog } from "./project-form-dialog";

const statusLabel: Record<ProjectStatus, string> = {
  active: "Active",
  on_hold: "On hold",
  completed: "Completed",
  archived: "Archived",
};

const statusClass: Record<ProjectStatus, string> = {
  active: "text-blue-600",
  on_hold: "text-orange-600",
  completed: "text-green-600",
  archived: "text-muted-foreground",
};

export function ProjectsClient({ userId }: { userId: string }) {
  const [showCreate, setShowCreate] = useState(false);
  const [filter, setFilter] = useState<"all" | ProjectStatus>("active");
  const [layout, setLayout] = useState<"list" | "board">("list");
  const [query, setQuery] = useState("");
  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [draggedProjectId, setDraggedProjectId] = useState<string | null>(null);
  const [today] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    syncNow(userId).catch(console.error);
  }, [userId]);

  async function handleDelete(projectId: string, projectName: string) {
    if (!window.confirm(`Delete "${projectName}"? This action cannot be undone.`)) return;

    setDeleteError(null);
    setDeletingProjectId(projectId);
    try {
      await deleteProject(userId, projectId);
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "Failed to delete project.");
    } finally {
      setDeletingProjectId(null);
    }
  }

  const projects = useLiveQuery(
    () => db.projects.where("user_id").equals(userId).filter(p => p._sync_status !== "deleted").toArray(),
    [userId], []
  );
  
  const milestones = useLiveQuery(
    () => db.project_milestones.where("user_id").equals(userId).filter(m => m._sync_status !== "deleted").toArray(),
    [userId], []
  );

  const searchedProjects = projects
    .filter((project) => project.name.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => (a.target_date ?? "9999-12-31").localeCompare(b.target_date ?? "9999-12-31"));
  const filtered = filter === "all" ? searchedProjects : searchedProjects.filter((project) => project.status === filter);
  const displayProjects = layout === "board" ? searchedProjects : filtered;
  const activeCount = projects.filter(p => p.status === "active").length;
  const isAtRisk = (projectId: string, targetDate: string | null, status: ProjectStatus) =>
    (status === "active" || status === "on_hold") &&
    milestones.some((milestone) =>
      milestone.project_id === projectId &&
      !milestone.completed_at &&
      milestone.due_on !== null &&
      milestone.due_on < today
    ) ||
    ((status === "active" || status === "on_hold") && targetDate !== null && targetDate < today);

  async function moveProject(projectId: string, status: ProjectStatus) {
    const project = projects.find((item) => item.id === projectId);
    setDraggedProjectId(null);
    if (!project || project.status === status) return;
    setDeleteError(null);
    try {
      await updateProject(userId, projectId, {
        name: project.name,
        description: project.description,
        objective: project.objective,
        status,
        start_date: project.start_date,
        target_date: project.target_date,
      });
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "Failed to update project status.");
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-6 py-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {activeCount} active · {projects.length} total
          </p>
        </div>
        <Button onClick={() => setShowCreate(true)}>New project</Button>
      </div>

      {layout === "list" && (
        <div className="flex flex-wrap gap-1 text-xs">
          {(["active", "on_hold", "completed", "archived", "all"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`rounded-md border px-2 py-1 ${
                filter === s ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-accent/50"
              }`}
            >
              {s === "all" ? "All" : statusLabel[s]}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search projects..."
          aria-label="Search projects"
          className="min-w-0 flex-1 rounded-xl border bg-card px-3 py-2 text-sm"
        />
        <div className="flex rounded-xl border bg-card p-1">
          {(["list", "board"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setLayout(mode)}
              className={`rounded-lg px-3 py-1.5 text-xs capitalize ${layout === mode ? "bg-accent text-foreground" : "text-muted-foreground"}`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {deleteError && <p role="alert" className="text-sm text-destructive">{deleteError}</p>}

      {displayProjects.length === 0 ? (
        <p className="rounded-md border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
          {filter === "active" ? "No active projects. Create one or switch the filter." : "No projects match this filter."}
        </p>
      ) : layout === "board" ? (
        <div className="grid gap-3 md:grid-cols-2">
          {(["active", "on_hold", "completed", "archived"] as ProjectStatus[]).map((status) => {
            const column = searchedProjects.filter((project) => project.status === status);
            return (
              <section
                key={status}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  if (draggedProjectId) void moveProject(draggedProjectId, status);
                }}
                className={`min-h-40 rounded-xl border bg-card/50 p-3 transition-colors ${draggedProjectId ? "border-dashed border-primary/40" : ""}`}
              >
                <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {statusLabel[status]} · {column.length}
                </h2>
                <div className="space-y-2">
                  {column.map((project) => {
                    const projectMilestones = milestones.filter((milestone) => milestone.project_id === project.id);
                    const completed = projectMilestones.filter((milestone) => milestone.completed_at).length;
                    const risk = isAtRisk(project.id, project.target_date, project.status);
                    return (
                      <Link
                        key={project.id}
                        href={`/projects/view?id=${encodeURIComponent(project.id)}`}
                        draggable
                        onDragStart={() => setDraggedProjectId(project.id)}
                        onDragEnd={() => setDraggedProjectId(null)}
                        className={`block rounded-lg border bg-card p-3 hover:border-primary/30 ${draggedProjectId === project.id ? "opacity-50" : ""}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-sm font-medium">{project.name}</span>
                          {risk && <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[9px] font-medium text-destructive">At risk</span>}
                        </div>
                        <p className="mt-1 text-[10px] text-muted-foreground">{completed}/{projectMilestones.length} milestones complete</p>
                      </Link>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <ul className="space-y-3">
          {filtered.map((p) => {
            const pMilestones = milestones.filter(m => m.project_id === p.id);
            const mDone = pMilestones.filter(m => m.completed_at).length;
            const mTotal = pMilestones.length;
            const mPct = mTotal > 0 ? (mDone / mTotal) * 100 : 0;

            return (
              <li key={p.id} className="flex items-start gap-3 rounded-xl border bg-card p-4 shadow-soft">
                <Link href={`/projects/view?id=${p.id}`} className="min-w-0 flex-1 space-y-2 hover:opacity-80">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium">{p.name}</span>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] uppercase ${statusClass[p.status]}`}>
                          {statusLabel[p.status]}
                        </span>
                        {p._sync_status === "pending" && (
                          <span className="text-[10px] text-accent-amber">Syncing...</span>
                        )}
                        {isAtRisk(p.id, p.target_date, p.status) && (
                          <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[9px] font-medium text-destructive">At risk</span>
                        )}
                      </div>
                      {p.objective && (
                        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{p.objective}</p>
                      )}
                    </div>
                    {p.target_date && (
                      <span className="shrink-0 text-xs text-muted-foreground">
                        Target {new Date(p.target_date + "T00:00:00").toLocaleDateString()}
                      </span>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground mb-1">
                      <span>Milestones</span>
                      <span>{mDone}/{mTotal}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <div className="h-full bg-foreground" style={{ width: `${mPct}%` }} />
                    </div>
                  </div>
                </Link>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Delete ${p.name}`}
                  title="Delete project"
                  disabled={deletingProjectId === p.id}
                  onClick={() => void handleDelete(p.id, p.name)}
                >
                  <Trash2 className="text-destructive" />
                </Button>
              </li>
            );
          })}
        </ul>
      )}

      {showCreate && (
        <ProjectFormDialog
          key="new-project"
          userId={userId}
          initial={null}
          onClose={() => setShowCreate(false)}
        />
      )}
    </div>
  );
}