"use client";

import type { LocalGoal } from "@/lib/local-db/db";
import { Button } from "@/components/ui/button";

export function GoalsTab({
  userId: _userId,
  defaultCurrency: _defaultCurrency,
  goals,
}: {
  userId: string;
  defaultCurrency: string;
  goals: LocalGoal[];
}) {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-muted-foreground">{goals.length} goals</p>
        <Button>New goal</Button>
      </div>
      {goals.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">No savings goals set.</p>}
    </div>
  );
}