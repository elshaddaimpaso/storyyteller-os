"use client";

import Link from "next/link";
import type { ProjectWithStats } from "@/lib/schemas/projects";

export function ActiveProjectsPanel({
  projects,
}: {
  projects: ProjectWithStats[];
}) {
  if (projects.length === 0) {
    return (
      <section className="rounded-lg border bg-card p-4">
        <h2 className="text-sm font-semibold">Active projects</h2>
        <p className="mt-2 text-xs text-muted-foreground">
          No active projects.{" "}
          <Link
            href="/projects"
            className="underline-offset-2 hover:underline"
          >
            Start one →
          </Link>
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-lg border bg-card p-4">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold">Active projects</h2>
        <span className="text-xs text-muted-foreground">
          {projects.length}
        </span>
      </div>
      <ul className="space-y-2">
        {projects.map((p) => {
          const mPct =
            p.milestone_total > 0
              ? (p.milestone_done / p.milestone_total) * 100
              : 0;
          return (
            <li key={p.id}>
              <Link
                href={`/projects/${p.id}`}
                className="block hover:opacity-80"
              >
                <div className="flex items-center justify-between text-sm">
                  <span className="truncate">{p.name}</span>
                  <span className="ml-2 shrink-0 text-xs text-muted-foreground">
                    {p.milestone_done}/{p.milestone_total}
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full bg-foreground"
                    style={{ width: `${mPct}%` }}
                  />
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
      <Link
        href="/projects"
        className="mt-3 inline-block text-xs text-muted-foreground underline-offset-2 hover:underline"
      >
        All projects →
      </Link>
    </section>
  );
}