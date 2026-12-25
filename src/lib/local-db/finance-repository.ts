import { db, type LocalCategory, type LocalTransaction, type LocalBudget, type LocalGoal } from "./db";
import { syncNow } from "./sync";
import type { CategoryInput, TransactionInput, BudgetInput, SavingsGoalInput } from "@/lib/schemas/finance";

function generateUUID(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// --- CATEGORIES ---

export async function createCategory(userId: string, input: CategoryInput) {
  const cat: LocalCategory = {
    id: generateUUID(),
    user_id: userId,
    name: input.name,
    kind: input.kind,
    deleted_at: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    _sync_status: "pending",
  };

  await db.transaction("rw", db.finance_categories, db.sync_queue, async () => {
    await db.finance_categories.add(cat);
    await db.sync_queue.add({ type: "CREATE", table: "finance_categories", payload: cat, timestamp: Date.now() });
  });
  syncNow(userId).catch(console.error);
}

export async function updateCategory(userId: string, id: string, input: CategoryInput) {
  const existing = await db.finance_categories.get(id);
  if (!existing || existing.user_id !== userId) throw new Error("Category not found.");

  const category: LocalCategory = {
    ...existing,
    name: input.name.trim(),
    kind: input.kind,
    updated_at: new Date().toISOString(),
    _sync_status: "pending",
  };

  await db.transaction("rw", db.finance_categories, db.sync_queue, async () => {
    await db.finance_categories.put(category);
    await db.sync_queue.add({ type: "UPDATE", table: "finance_categories", payload: category, timestamp: Date.now() });
  });
  syncNow(userId).catch(console.error);
}

export async function deleteCategory(userId: string, id: string) {
  const now = new Date().toISOString();
  const existing = await db.finance_categories.get(id);
  if (!existing || existing.user_id !== userId) throw new Error("Category not found.");
  await db.transaction("rw", db.finance_categories, db.sync_queue, async () => {
    await db.finance_categories.update(id, { _sync_status: "deleted", deleted_at: now });
    await db.sync_queue.add({ type: "DELETE", table: "finance_categories", payload: { id }, timestamp: Date.now() });
  });
  syncNow(userId).catch(console.error);
}

// --- TRANSACTIONS ---

export async function createTransaction(userId: string, input: TransactionInput) {
  const tx: LocalTransaction = {
    id: generateUUID(),
    user_id: userId,
    category_id: input.category_id,
    kind: input.kind,
    amount: input.amount.toString(),
    currency: input.currency,
    occurred_on: input.occurred_on,
    notes: input.notes || null,
    merchant: input.merchant || null,
    receipt_url: input.receipt_url || null,
    recurrence_rule: input.recurrence_rule || "none",
    deleted_at: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    _sync_status: "pending",
  };

  await db.transaction("rw", db.transactions, db.sync_queue, async () => {
    await db.transactions.add(tx);
    await db.sync_queue.add({ type: "CREATE", table: "transactions", payload: tx, timestamp: Date.now() });
  });
  syncNow(userId).catch(console.error);
}

export async function updateTransaction(userId: string, id: string, input: TransactionInput) {
  const existing = await db.transactions.get(id);
  if (!existing || existing.user_id !== userId) throw new Error("Transaction not found.");

  const tx: LocalTransaction = {
    ...existing,
    category_id: input.category_id,
    kind: input.kind,
    amount: input.amount.toString(),
    currency: input.currency,
    occurred_on: input.occurred_on,
    notes: input.notes || null,
    merchant: input.merchant || null,
    receipt_url: input.receipt_url || null,
    recurrence_rule: input.recurrence_rule || "none",
    updated_at: new Date().toISOString(),
    _sync_status: "pending",
  };

  await db.transaction("rw", db.transactions, db.sync_queue, async () => {
    await db.transactions.put(tx);
    await db.sync_queue.add({ type: "UPDATE", table: "transactions", payload: tx, timestamp: Date.now() });
  });
  syncNow(userId).catch(console.error);
}

export async function deleteTransaction(userId: string, id: string) {
  const now = new Date().toISOString();
  const existing = await db.transactions.get(id);
  if (!existing || existing.user_id !== userId) throw new Error("Transaction not found.");
  await db.transaction("rw", db.transactions, db.sync_queue, async () => {
    await db.transactions.update(id, { _sync_status: "deleted", deleted_at: now });
    await db.sync_queue.add({ type: "DELETE", table: "transactions", payload: { id }, timestamp: Date.now() });
  });
  syncNow(userId).catch(console.error);
}

// --- BUDGETS ---

export async function createBudget(userId: string, input: BudgetInput) {
  const budget: LocalBudget = {
    id: generateUUID(),
    user_id: userId,
    category_id: input.category_id,
    month: input.month,
    limit_amount: input.limit_amount.toString(),
    currency: input.currency,
    deleted_at: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    _sync_status: "pending",
  };

  await db.transaction("rw", db.budgets, db.sync_queue, async () => {
    await db.budgets.add(budget);
    await db.sync_queue.add({ type: "CREATE", table: "budgets", payload: budget, timestamp: Date.now() });
  });
  syncNow(userId).catch(console.error);
}

export async function updateBudget(userId: string, id: string, input: BudgetInput) {
  const existing = await db.budgets.get(id);
  if (!existing || existing.user_id !== userId) throw new Error("Budget not found.");

  const budget: LocalBudget = {
    ...existing,
    category_id: input.category_id,
    month: input.month,
    limit_amount: input.limit_amount.toString(),
    currency: input.currency,
    updated_at: new Date().toISOString(),
    _sync_status: "pending",
  };

  await db.transaction("rw", db.budgets, db.sync_queue, async () => {
    await db.budgets.put(budget);
    await db.sync_queue.add({ type: "UPDATE", table: "budgets", payload: budget, timestamp: Date.now() });
  });
  syncNow(userId).catch(console.error);
}

export async function deleteBudget(userId: string, id: string) {
  const now = new Date().toISOString();
  const existing = await db.budgets.get(id);
  if (!existing || existing.user_id !== userId) throw new Error("Budget not found.");
  await db.transaction("rw", db.budgets, db.sync_queue, async () => {
    await db.budgets.update(id, { _sync_status: "deleted", deleted_at: now });
    await db.sync_queue.add({ type: "DELETE", table: "budgets", payload: { id }, timestamp: Date.now() });
  });
  syncNow(userId).catch(console.error);
}

// --- SAVINGS GOALS ---

export async function createGoal(userId: string, input: SavingsGoalInput) {
  const goal: LocalGoal = {
    id: generateUUID(),
    user_id: userId,
    name: input.name,
    target_amount: input.target_amount.toString(),
    current_amount: input.current_amount.toString(),
    currency: input.currency,
    deadline: input.deadline || null,
    deleted_at: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    _sync_status: "pending",
  };

  await db.transaction("rw", db.savings_goals, db.sync_queue, async () => {
    await db.savings_goals.add(goal);
    await db.sync_queue.add({ type: "CREATE", table: "savings_goals", payload: goal, timestamp: Date.now() });
  });
  syncNow(userId).catch(console.error);
}

export async function updateGoal(userId: string, id: string, input: SavingsGoalInput) {
  const existing = await db.savings_goals.get(id);
  if (!existing || existing.user_id !== userId) throw new Error("Savings goal not found.");

  const goal: LocalGoal = {
    ...existing,
    name: input.name.trim(),
    target_amount: input.target_amount.toString(),
    current_amount: input.current_amount.toString(),
    currency: input.currency,
    deadline: input.deadline || null,
    updated_at: new Date().toISOString(),
    _sync_status: "pending",
  };

  await db.transaction("rw", db.savings_goals, db.sync_queue, async () => {
    await db.savings_goals.put(goal);
    await db.sync_queue.add({ type: "UPDATE", table: "savings_goals", payload: goal, timestamp: Date.now() });
  });
  syncNow(userId).catch(console.error);
}

export async function deleteGoal(userId: string, id: string) {
  const now = new Date().toISOString();
  const existing = await db.savings_goals.get(id);
  if (!existing || existing.user_id !== userId) throw new Error("Savings goal not found.");
  await db.transaction("rw", db.savings_goals, db.sync_queue, async () => {
    await db.savings_goals.update(id, { _sync_status: "deleted", deleted_at: now });
    await db.sync_queue.add({ type: "DELETE", table: "savings_goals", payload: { id }, timestamp: Date.now() });
  });
  syncNow(userId).catch(console.error);
}