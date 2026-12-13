"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { createStudyGoal, deleteStudyGoal } from "@/lib/queries/study";
import type { StudyGoal } from "@/lib/schemas/study";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/desktop/dialog";
import { ProgressBar } from "@/components/ui/progress-bar";

export function StudyGoalsPanel({ goals }: { goals: StudyGoal[] }) {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("");

  const invalidate = () => qc.invalidateQueries({ queryKey: ["study-goals"] });

  const createMut = useMutation({
    mutationFn: createStudyGoal,
    onSuccess: (r) => {
      if (r.error) return alert(r.error);
      invalidate();
      setShowForm(false);
      setTitle("");
      setTarget("");
    },
  });

  const delMut = useMutation({
    mutationFn: deleteStudyGoal,
    onSuccess: invalidate,
  });

  return (
    <GlassCard className="p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-tight">Daily Goals</h2>
        <Button variant="ghost" size="icon" onClick={() => setShowForm(true)} className="size-6 text-muted-foreground">
          <Plus className="size-4" />
        </Button>
      </div>

      {goals.length === 0 ? (
        <p className="text-xs text-muted-foreground">No goals set. Add one to stay focused.</p>
      ) : (
        <ul className="space-y-4">
          {goals.map((g) => (
            <li key={g.id} className="group">
              <div className="flex items-start justify-between mb-1">
                <span className="text-xs font-medium">{g.title}</span>
                <button onClick={() => delMut.mutate(g.id)} className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-opacity">
                  <Trash2 className="size-3" />
                </button>
              </div>
              <ProgressBar value={0} accent="green" />
              <p className="text-[10px] text-muted-foreground mt-1 text-right">{g.target_minutes} mins target</p>
            </li>
          ))}
        </ul>
      )}

      {showForm && (
        <Modal open onClose={() => setShowForm(false)} title="New Study Goal">
          <form onSubmit={(e) => { e.preventDefault(); createMut.mutate({ title, target_minutes: Number(target), period: "daily" }); }} className="space-y-3">
            <input required value={title} onChange={e => setTitle(e.target.value)} placeholder="Goal title" className="w-full rounded border bg-background p-2 text-sm" />
            <input required type="number" min="1" value={target} onChange={e => setTarget(e.target.value)} placeholder="Target minutes" className="w-full rounded border bg-background p-2 text-sm" />
            <Button type="submit" disabled={createMut.isPending} className="w-full">Save Goal</Button>
          </form>
        </Modal>
      )}
    </GlassCard>
  );
}