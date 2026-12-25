import { z } from "zod";

export const financeKindSchema = z.enum(["income", "expense"]);
export type FinanceKind = z.infer<typeof financeKindSchema>;

export const categoryInputSchema = z.object({
  name: z.string().min(1, "Name required").max(100),
  kind: financeKindSchema.default("expense"),
});
export type CategoryInput = z.infer<typeof categoryInputSchema>;

export const transactionInputSchema = z.object({
  category_id: z.string().uuid().nullable(),
  kind: financeKindSchema,
  amount: z.number().nonnegative().max(1e10),
  currency: z.string().min(1).max(10).default("MWK"),
  occurred_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  notes: z.string().max(2000).optional().nullable(),
  merchant: z.string().max(200).optional().nullable(),
  receipt_url: z.string().url().optional().nullable(),
  recurrence_rule: z.enum(["none", "daily", "weekly", "monthly"]).default("none"),
});
export type TransactionInput = z.infer<typeof transactionInputSchema>;

export const budgetInputSchema = z.object({
  category_id: z.string().uuid(),
  month: z.string().regex(/^\d{4}-\d{2}-01$/, "Month must be YYYY-MM-01"),
  limit_amount: z.number().nonnegative().max(1e10),
  currency: z.string().min(1).max(10).default("MWK"),
});
export type BudgetInput = z.infer<typeof budgetInputSchema>;

export const savingsGoalInputSchema = z.object({
  name: z.string().min(1, "Name required").max(150),
  target_amount: z.number().positive().max(1e10),
  current_amount: z.number().nonnegative().max(1e10).default(0),
  currency: z.string().min(1).max(10).default("MWK"),
  deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
});
export type SavingsGoalInput = z.infer<typeof savingsGoalInputSchema>;

export type FinanceCategory = {
  id: string;
  user_id: string;
  name: string;
  kind: FinanceKind;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Transaction = {
  id: string;
  user_id: string;
  category_id: string | null;
  kind: FinanceKind;
  amount: string; // supabase returns numeric as string
  currency: string;
  occurred_on: string;
  notes: string | null;
  merchant: string | null;
  receipt_url: string | null;
  recurrence_rule: "none" | "daily" | "weekly" | "monthly";
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Budget = {
  id: string;
  user_id: string;
  category_id: string;
  month: string;
  limit_amount: string;
  currency: string;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type SavingsGoal = {
  id: string;
  user_id: string;
  name: string;
  target_amount: string;
  current_amount: string;
  currency: string;
  deadline: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type BudgetWithSpent = Budget & {
  category: FinanceCategory | null;
  spent: number;
  remaining: number;
};