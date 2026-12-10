"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { listProjectsWithStats } from "@/lib/queries/projects";
import type { ProjectWithStats, ProjectStatus } from "@/lib/schemas/projects";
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

export function ProjectsClient({
  initialProjects,
}: {
  initialProjects: ProjectWithStats[];
}) {
  const [showCreate, setShowCreate] = useState(false);
  const [filter, setFilter] = useState<"all" | ProjectStatus>("active");

  const { data: projects = initialProjects } = useQuery({
    queryKey: ["projects-with-stats"],
    queryFn: listProjectsWithStats,
    initialData: initialProjects,
  });

  const filtered =
    filter === "all" ? projects : projects.filter((p) => p.status === filter);

  const activeCount = projects.filter((p) => p.status === "active").length;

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
        {(
          ["active", "on_hold", "completed", "archived", "all"] as const
        ).map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`rounded-md border px-2 py-1 ${
              filter === s
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:bg-accent/50"
            }`}
          >
            {s === "all" ? "All" : statusLabel[s]}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-md border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
          {filter === "active"
            ? "No active projects. Create one or switch the filter."
            : "No projects match this filter."}
        </p>
      ) : (
        <ul className="space-y-3">
          {filtered.map((p) => {
            const mPct =
              p.milestone_total > 0
                ? (p.milestone_done / p.milestone_total) * 100
                : 0;
            const tPct =
              p.task_total > 0 ? (p.task_done / p.task_total) * 100 : 0;
            return (
              <li key={p.id} className="rounded-lg border bg-card p-4">
                <Link
                  href={`/projects/${p.id}`}
                  className="block space-y-2 hover:opacity-80"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium">{p.name}</span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] uppercase ${statusClass[p.status]}`}
                        >
                          {statusLabel[p.status]}
                        </span>
                      </div>
                      {p.objective && (
                        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                          {p.objective}
                        </p>
                      )}
                    </div>
                    {p.target_date && (
                      <span className="shrink-0 text-xs text-muted-foreground">
                        Target{" "}
                        {new Date(
                          p.target_date + "T00:00:00"
                        ).toLocaleDateString()}
                      </span>
                    )}
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                        <span>Milestones</span>
                        <span>
                          {p.milestone_done}/{p.milestone_total}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full bg-foreground"
                          style={{ width: `${mPct}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                        <span>Tasks</span>
                        <span>
                          {p.task_done}/{p.task_total}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full bg-foreground"
                          style={{ width: `${tPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {showCreate && (
        <ProjectFormDialog
          key="new-project"
          initial={null}
          onClose={() => setShowCreate(false)}
        />
      )}
    </div>
  );
}