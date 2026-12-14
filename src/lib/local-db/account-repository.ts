import { db } from "./db";

const userTables = [
  db.tasks,
  db.notes,
  db.finance_categories,
  db.transactions,
  db.budgets,
  db.savings_goals,
  db.daily_reviews,
  db.habits,
  db.habit_logs,
  db.commitments,
  db.scripture_bookmarks,
  db.prayers,
  db.spiritual_reflections,
  db.contacts,
  db.follow_ups,
  db.meetings,
  db.projects,
  db.project_milestones,
  db.courses,
  db.modules,
  db.topics,
  db.lectures,
  db.assessments,
] as const;

export async function deleteLocalAccountData(userId: string): Promise<void> {
  await db.transaction("rw", [...userTables, db.sync_queue], async () => {
    const idsByTable = new Map<string, Set<string>>();

    for (const table of userTables) {
      const ids = await table.where("user_id").equals(userId).primaryKeys();
      idsByTable.set(table.name, new Set(ids));
      await table.where("user_id").equals(userId).delete();
    }

    const queuedOperations = await db.sync_queue.toArray();
    for (const operation of queuedOperations) {
      const payload = operation.payload;
      const belongsToUser =
        "user_id" in payload && payload.user_id === userId;
      const payloadId = typeof payload.id === "string" ? payload.id : null;
      const referencesUserRecord =
        payloadId !== null && idsByTable.get(operation.table)?.has(payloadId);

      if ((belongsToUser || referencesUserRecord) && operation.id !== undefined) {
        await db.sync_queue.delete(operation.id);
      }
    }
  });
}
