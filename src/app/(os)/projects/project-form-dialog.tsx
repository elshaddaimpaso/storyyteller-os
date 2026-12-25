"use client";

import { useState } from "react";
import { createProject, updateProject } from "@/lib/local-db/projects-repository";
import type { Project, ProjectStatus } from "@/lib/schemas/projects";
import { Modal } from "@/components/desktop/dialog";
import { Button } from "@/components/ui/button";

export function ProjectFormDialog({
  onClose,
  initial,
  userId,
}: {
  onClose: () => void;
  initial: Project | null;
  userId: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [name, setName] = useState(initial?.name ?? "");
  const [objective, setObjective] = useState(initial?.objective ?? "");
  const [status, setStatus] = useState<ProjectStatus>(initial?.status ?? "active");
  const [targetDate, setTargetDate] = useState(initial?.target_date ?? "");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    
    try {
      const input = {
        name: name.trim(),
        objective: objective.trim() || null,
        description: initial?.description ?? null,
        status,
        start_date: initial?.start_date ?? null,
        target_date: targetDate || null,
      };
      if (initial) await updateProject(userId, initial.id, input);
      else await createProject(userId, input);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save");
      setSubmitting(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={initial ? "Edit project" : "New project"}>
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && <p className="text-xs text-destructive">{error}</p>}
        <div>
          <label className="text-xs font-medium">Name</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <div>
          <label className="text-xs font-medium">Objective</label>
          <input value={objective} onChange={(e) => setObjective(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium">Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value as ProjectStatus)} className="mt-1 w-full rounded border p-2 text-sm">
              <option value="active">Active</option>
              <option value="on_hold">On hold</option>
              <option value="completed">Completed</option>
              <option value="archived">Archived</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium">Target Date</label>
            <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
        </div>
        <Button type="submit" disabled={submitting} className="w-full">{submitting ? "Saving..." : "Save"}</Button>
      </form>
    </Modal>
  );
}