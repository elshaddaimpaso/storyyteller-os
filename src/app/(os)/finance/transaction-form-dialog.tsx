"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  createTransaction,
  updateTransaction,
} from "@/lib/local-db/finance-repository";
import type { LocalCategory, LocalTransaction } from "@/lib/local-db/db";
import type { FinanceKind } from "@/lib/schemas/finance";
import { Modal } from "@/components/desktop/dialog";
import { Button } from "@/components/ui/button";

export function TransactionFormDialog({
  onClose,
  initial,
  userId,
  defaultCurrency,
  categories,
  initialKind,
}: {
  onClose: () => void;
  initial: LocalTransaction | null;
  userId: string;
  defaultCurrency: string;
  categories: LocalCategory[];
  initialKind?: FinanceKind;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [kind, setKind] = useState<FinanceKind>(initial?.kind ?? initialKind ?? "expense");
  const [categoryId, setCategoryId] = useState(initial?.category_id ?? "");
  const [amount, setAmount] = useState(initial ? String(Number(initial.amount)) : "");
  const [currency, setCurrency] = useState(initial?.currency ?? defaultCurrency);
  const [occurredOn, setOccurredOn] = useState(initial?.occurred_on ?? new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [merchant, setMerchant] = useState(initial?.merchant ?? "");
  const [receiptUrl, setReceiptUrl] = useState(initial?.receipt_url ?? "");
  const [recurrenceRule, setRecurrenceRule] = useState<"none" | "daily" | "weekly" | "monthly">(initial?.recurrence_rule ?? "none");

  const filteredCategories = categories.filter((c) => c.kind === kind);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError("Amount must be a positive number.");
      setSubmitting(false);
      return;
    }

    try {
      const input = {
        category_id: categoryId || null,
        kind,
        amount: amt,
        currency: currency.trim().toUpperCase(),
        occurred_on: occurredOn,
        notes: notes.trim() || null,
        merchant: merchant.trim() || null,
        receipt_url: receiptUrl.trim() || null,
        recurrence_rule: recurrenceRule,
      };
      if (initial) await updateTransaction(userId, initial.id, input);
      else await createTransaction(userId, input);
      onClose();
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save");
      setSubmitting(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={initial ? "Edit transaction" : "New transaction"}>
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && <p className="text-xs text-destructive">{error}</p>}
        <div className="flex gap-1">
          {(["expense", "income"] as FinanceKind[]).map((k) => (
            <button
              key={k} type="button" onClick={() => { setKind(k); setCategoryId(""); }}
              className={`flex-1 rounded border p-2 text-sm ${kind === k ? "bg-accent" : ""}`}
            >
              {k.charAt(0).toUpperCase() + k.slice(1)}
            </button>
          ))}
        </div>
        <div>
          <label className="text-xs font-medium">Category</label>
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm">
            <option value="">Uncategorised</option>
            {filteredCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium">Amount</label>
            <input required type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium">Currency</label>
            <input value={currency} onChange={(e) => setCurrency(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
        </div>
        <div>
          <label className="text-xs font-medium">Date</label>
          <input required type="date" value={occurredOn} onChange={(e) => setOccurredOn(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <div>
          <label className="text-xs font-medium">Notes (optional)</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} className="mt-1 w-full rounded border p-2 text-sm" rows={3} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium">Merchant</label>
            <input value={merchant} onChange={(event) => setMerchant(event.target.value)} maxLength={200} className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium">Receipt URL</label>
            <input type="url" value={receiptUrl} onChange={(event) => setReceiptUrl(event.target.value)} placeholder="https://" className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
        </div>
        <div>
          <label className="text-xs font-medium">Repeats</label>
          <select value={recurrenceRule} onChange={(event) => setRecurrenceRule(event.target.value as typeof recurrenceRule)} className="mt-1 w-full rounded border p-2 text-sm">
            <option value="none">Does not repeat</option>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
        </div>
        <Button type="submit" disabled={submitting} className="w-full">{submitting ? "Saving..." : "Save"}</Button>
      </form>
    </Modal>
  );
}