"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/local-db/db";
import { deleteProject } from "@/lib/local-db/projects-repository";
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
  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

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

  const filtered = filter === "all" ? projects : projects.filter(p => p.status === filter);
  const activeCount = projects.filter(p => p.status === "active").length;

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

      {deleteError && <p role="alert" className="text-sm text-destructive">{deleteError}</p>}

      {filtered.length === 0 ? (
        <p className="rounded-md border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
          {filter === "active" ? "No active projects. Create one or switch the filter." : "No projects match this filter."}
        </p>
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