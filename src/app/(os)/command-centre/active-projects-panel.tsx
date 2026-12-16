"use client";

import Link from "next/link";
import { FolderKanban } from "lucide-react";
import type { ProjectWithStats } from "@/lib/schemas/projects";
import { ProgressBar } from "@/components/ui/progress-bar";
import { EmptyState } from "@/components/ui/empty-state";
import { DashboardWidgetCard } from "@/components/ui/dashboard-widget-card";

export function ActiveProjectsPanel({
  projects,
}: {
  projects: ProjectWithStats[];
}) {
  return (
    <DashboardWidgetCard
      widgetId="active-projects"
      variant="surface"
      className="flex flex-col p-3 md:p-5"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold tracking-tight">
            Active projects
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Milestone completion by target date
          </p>
        </div>
      </div>

      {projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No active projects"
          hint="Start one to track milestones and tasks."
          action={
            <Link
              href="/projects"
              className="text-xs font-medium text-accent-cyan underline-offset-2 hover:underline"
            >
              Start one →
            </Link>
          }
        />
      ) : (
        <ul className="space-y-3">
          {projects.map((p) => {
            const mPct =
              p.milestone_total > 0
                ? (p.milestone_done / p.milestone_total) * 100
                : 0;
            return (
              <li key={p.id}>
                {/* UPDATED LINK HERE */}
                <Link
                  href={`/projects/view?id=${p.id}`}
                  className="block transition-opacity hover:opacity-90"
                >
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="truncate font-medium">{p.name}</span>
                    <span className="ml-2 shrink-0 font-mono tabular-nums text-muted-foreground">
                      {p.milestone_done}/{p.milestone_total}
                    </span>
                  </div>
                  <ProgressBar value={mPct} accent="cyan" size="sm" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <Link
        href="/projects"
        className="mt-4 inline-block text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
      >
        All projects →
      </Link>
    </DashboardWidgetCard>
  );
}