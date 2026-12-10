import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type {
  FinanceCategory,
  Transaction,
  SavingsGoal,
} from "@/lib/schemas/finance";
import { listBudgetsForMonth } from "@/lib/queries/finance";
import { FinanceClient } from "./finance-client";

function currentMonthFirst(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}
function todayLocalDate(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export default async function Page() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const month = currentMonthFirst();
  const monthEnd = (() => {
    const [y, m] = month.split("-").map(Number);
    const ny = m === 12 ? y + 1 : y;
    const nm = m === 12 ? 1 : m + 1;
    return `${ny}-${String(nm).padStart(2, "0")}-01`;
  })();

  const [
    categoriesRes,
    transactionsRes,
    goalsRes,
    budgetsWithSpent,
    monthTransactionsRes,
    profileRes,
  ] = await Promise.all([
    supabase
      .from("finance_categories")
      .select("*")
      .is("deleted_at", null)
      .order("kind")
      .order("name"),
    supabase
      .from("transactions")
      .select("*")
      .is("deleted_at", null)
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("savings_goals")
      .select("*")
      .is("deleted_at", null)
      .order("created_at", { ascending: false }),
    listBudgetsForMonth(month),
    supabase
      .from("transactions")
      .select("kind, amount")
      .is("deleted_at", null)
      .gte("occurred_on", month)
      .lt("occurred_on", monthEnd),
    supabase.from("profiles").select("currency").eq("id", user.id).single(),
  ]);

  let income = 0;
  let expense = 0;
  for (const t of monthTransactionsRes.data ?? []) {
    const amt = Number(t.amount);
    if (t.kind === "income") income += amt;
    else expense += amt;
  }

  return (
    <FinanceClient
      today={todayLocalDate()}
      currentMonth={month}
      defaultCurrency={profileRes.data?.currency ?? "MWK"}
      initialCategories={(categoriesRes.data ?? []) as FinanceCategory[]}
      initialTransactions={(transactionsRes.data ?? []) as Transaction[]}
      initialGoals={(goalsRes.data ?? []) as SavingsGoal[]}
      initialBudgets={budgetsWithSpent}
      monthIncome={income}
      monthExpense={expense}
    />
  );
}