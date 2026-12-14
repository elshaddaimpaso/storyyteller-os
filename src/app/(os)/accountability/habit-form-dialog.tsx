"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { db } from "@/lib/local-db/db";
import { syncNow } from "@/lib/local-db/sync";
import type { LocalHabit } from "@/lib/local-db/db";
import type { HabitFrequency } from "@/lib/schemas/accountability";
import { Modal } from "@/components/desktop/dialog";
import { Button } from "@/components/ui/button";

export function HabitFormDialog({
  onClose,
  initial,
  userId,
}: {
  onClose: () => void;
  initial: LocalHabit | null;
  userId: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [name, setName] = useState(initial?.name ?? "");
  const [frequency, setFrequency] = useState<HabitFrequency>(initial?.frequency ?? "daily");
  const [target, setTarget] = useState(initial?.target_per_period ?? 1);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (!initial) {
        const id = crypto.randomUUID ? crypto.randomUUID() : "xxxx-xxxx";
        const habit = {
          id,
          user_id: userId,
          name: name.trim(),
          description: null,
          frequency,
          target_per_period: target,
          deleted_at: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          _sync_status: "pending" as const,
        };
        await db.transaction("rw", db.habits, db.sync_queue, async () => {
          await db.habits.add(habit);
          await db.sync_queue.add({ type: "CREATE", table: "habits", payload: habit, timestamp: Date.now() });
        });
        syncNow(userId).catch(console.error);
      }
      onClose();
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save");
      setSubmitting(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={initial ? "Edit habit" : "New habit"}>
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && <p className="text-xs text-destructive">{error}</p>}
        <div>
          <label className="text-xs font-medium">Name</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium">Frequency</label>
            <select value={frequency} onChange={(e) => setFrequency(e.target.value as HabitFrequency)} className="mt-1 w-full rounded border p-2 text-sm">
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium">Target</label>
            <input type="number" min="1" value={target} onChange={(e) => setTarget(Number(e.target.value))} className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
        </div>
        <Button type="submit" disabled={submitting} className="w-full">{submitting ? "Saving..." : "Save"}</Button>
      </form>
    </Modal>
  );
}