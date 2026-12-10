"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  createSavingsGoal,
  updateSavingsGoal,
} from "@/lib/queries/finance";
import type { SavingsGoal } from "@/lib/schemas/finance";
import { Modal } from "@/components/desktop/dialog";
import { Button } from "@/components/ui/button";

export function GoalFormDialog({
  onClose,
  initial,
  defaultCurrency,
}: {
  onClose: () => void;
  initial: SavingsGoal | null;
  defaultCurrency: string;
}) {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState(initial?.name ?? "");
  const [target, setTarget] = useState(
    initial ? String(Number(initial.target_amount)) : ""
  );
  const [current, setCurrent] = useState(
    initial ? String(Number(initial.current_amount)) : "0"
  );
  const [currency, setCurrency] = useState(initial?.currency ?? defaultCurrency);
  const [deadline, setDeadline] = useState(initial?.deadline ?? "");

  const invalidate = () =>
    qc.invalidateQueries({ queryKey: ["savings-goals"] });

  const createMut = useMutation({
    mutationFn: createSavingsGoal,
    onSuccess: (r) => {
      if (r.error) return setError(r.error);
      invalidate();
      onClose();
    },
  });
  const updateMut = useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: Parameters<typeof updateSavingsGoal>[1];
    }) => updateSavingsGoal(id, input),
    onSuccess: (r) => {
      if (r.error) return setError(r.error);
      invalidate();
      onClose();
    },
  });

  const submitting = createMut.isPending || updateMut.isPending;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const tgt = Number(target);
    const cur = Number(current) || 0;
    if (!Number.isFinite(tgt) || tgt <= 0) {
      return setError("Target must be a positive number.");
    }
    const input = {
      name: name.trim(),
      target_amount: tgt,
      current_amount: cur,
      currency: currency.trim().toUpperCase(),
      deadline: deadline || null,
    };
    if (initial) updateMut.mutate({ id: initial.id, input });
    else createMut.mutate(input);
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? "Edit savings goal" : "New savings goal"}
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && (
          <p className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        )}
        <div>
          <label className="text-xs font-medium">Name</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Emergency fund, Laptop"
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium">Target amount</label>
            <input
              required
              type="number"
              min="0"
              step="0.01"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div>
            <label className="text-xs font-medium">Already saved</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium">Currency</label>
            <input
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium">Deadline (optional)</label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? "Saving…" : "Save"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}