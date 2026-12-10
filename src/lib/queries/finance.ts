"use server";

import { createClient } from "@/lib/supabase/server";
import {
  categoryInputSchema,
  transactionInputSchema,
  budgetInputSchema,
  savingsGoalInputSchema,
  type CategoryInput,
  type TransactionInput,
  type BudgetInput,
  type SavingsGoalInput,
  type FinanceCategory,
  type Transaction,
  type Budget,
  type SavingsGoal,
  type BudgetWithSpent,
} from "@/lib/schemas/finance";

type ActionResult = { error: string | null };

const TRANSACTION_FIELDS =
  "id, user_id, category_id, kind, amount, currency, occurred_on, notes, deleted_at, created_at, updated_at";
const BUDGET_FIELDS =
  "id, user_id, category_id, month, limit_amount, currency, deleted_at, created_at, updated_at";
const GOAL_FIELDS =
  "id, user_id, name, target_amount, current_amount, currency, deadline, deleted_at, created_at, updated_at";

// ---- Categories --------------------------------------------

export async function listCategories(): Promise<FinanceCategory[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from("finance_categories")
    .select("*")
    .is("deleted_at", null)
    .order("kind")
    .order("name");
  return (data ?? []) as FinanceCategory[];
}

export async function createCategory(input: CategoryInput): Promise<ActionResult> {
  const parsed = categoryInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase.from("finance_categories").insert({
    name: parsed.data.name.trim(),
    kind: parsed.data.kind,
    user_id: user.id,
  });
  return { error: error?.message ?? null };
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("finance_categories")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

// ---- Transactions ------------------------------------------

export async function listTransactions(limit = 200): Promise<Transaction[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from("transactions")
    .select(TRANSACTION_FIELDS)
    .is("deleted_at", null)
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as Transaction[];
}

export async function createTransaction(
  input: TransactionInput
): Promise<ActionResult> {
  const parsed = transactionInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase.from("transactions").insert({
    ...parsed.data,
    notes: parsed.data.notes?.trim() || null,
    user_id: user.id,
  });
  return { error: error?.message ?? null };
}

export async function updateTransaction(
  id: string,
  input: TransactionInput
): Promise<ActionResult> {
  const parsed = transactionInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("transactions")
    .update({ ...parsed.data, notes: parsed.data.notes?.trim() || null })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function deleteTransaction(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("transactions")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

// ---- Budgets -----------------------------------------------

export async function listBudgetsForMonth(
  month: string
): Promise<BudgetWithSpent[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const [budgetsRes, categoriesRes, transactionsRes] = await Promise.all([
    supabase
      .from("budgets")
      .select(BUDGET_FIELDS)
      .eq("month", month)
      .is("deleted_at", null)
      .order("created_at"),
    supabase
      .from("finance_categories")
      .select("*")
      .is("deleted_at", null),
    supabase
      .from("transactions")
      .select("category_id, amount, kind")
      .eq("kind", "expense")
      .gte("occurred_on", month)
      .lt("occurred_on", nextMonthFirst(month))
      .is("deleted_at", null),
  ]);

  const categories = (categoriesRes.data ?? []) as FinanceCategory[];
  const catById = new Map(categories.map((c) => [c.id, c]));

  const spentByCategory: Record<string, number> = {};
  for (const t of transactionsRes.data ?? []) {
    const key = t.category_id ?? "__none__";
    spentByCategory[key] = (spentByCategory[key] ?? 0) + Number(t.amount);
  }

  return ((budgetsRes.data ?? []) as Budget[]).map((b) => {
    const spent = spentByCategory[b.category_id] ?? 0;
    const limit = Number(b.limit_amount);
    return {
      ...b,
      category: catById.get(b.category_id) ?? null,
      spent,
      remaining: limit - spent,
    };
  });
}

export async function createBudget(input: BudgetInput): Promise<ActionResult> {
  const parsed = budgetInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase.from("budgets").insert({
    ...parsed.data,
    user_id: user.id,
  });
  return { error: error?.message ?? null };
}

export async function updateBudget(
  id: string,
  input: BudgetInput
): Promise<ActionResult> {
  const parsed = budgetInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("budgets")
    .update({ limit_amount: parsed.data.limit_amount, currency: parsed.data.currency })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function deleteBudget(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("budgets")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

function nextMonthFirst(month: string): string {
  const [y, m] = month.split("-").map(Number);
  const ny = m === 12 ? y + 1 : y;
  const nm = m === 12 ? 1 : m + 1;
  return `${ny}-${String(nm).padStart(2, "0")}-01`;
}

// ---- Savings goals -----------------------------------------

export async function listSavingsGoals(): Promise<SavingsGoal[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from("savings_goals")
    .select(GOAL_FIELDS)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  return (data ?? []) as SavingsGoal[];
}

export async function createSavingsGoal(
  input: SavingsGoalInput
): Promise<ActionResult> {
  const parsed = savingsGoalInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase.from("savings_goals").insert({
    ...parsed.data,
    name: parsed.data.name.trim(),
    user_id: user.id,
  });
  return { error: error?.message ?? null };
}

export async function updateSavingsGoal(
  id: string,
  input: SavingsGoalInput
): Promise<ActionResult> {
  const parsed = savingsGoalInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("savings_goals")
    .update({
      name: parsed.data.name.trim(),
      target_amount: parsed.data.target_amount,
      current_amount: parsed.data.current_amount,
      currency: parsed.data.currency,
      deadline: parsed.data.deadline || null,
    })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function deleteSavingsGoal(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("savings_goals")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}