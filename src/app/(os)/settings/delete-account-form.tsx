"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { deleteAccount } from "@/app/(auth)/delete-account-action";
import { deleteLocalAccountData } from "@/lib/local-db/account-repository";

export function DeleteAccountForm({
  userId,
  email,
}: {
  userId: string;
  email: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !window.confirm(
        "This permanently deletes your account and cannot be undone. Continue?"
      )
    ) {
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const result = await deleteAccount(new FormData(event.currentTarget));
      if (result.error) {
        setError(result.error);
        return;
      }

      let message = "Your account has been deleted.";
      try {
        await deleteLocalAccountData(userId);
      } catch (reason) {
        console.error("Could not clear local account data:", reason);
        message =
          "Your account was deleted, but local data could not be cleared on this device. Clear this site's browser data.";
      }
      router.replace(`/sign-in?message=${encodeURIComponent(message)}`);
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not delete the account.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div>
        <label htmlFor="delete-account-email" className="text-xs font-medium">
          Type {email || "your account email"} to confirm
        </label>
        <input
          id="delete-account-email"
          name="confirm_email"
          type="email"
          required
          autoComplete="email"
          className="mt-1 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-destructive"
        />
      </div>
      <div>
        <label htmlFor="delete-account-password" className="text-xs font-medium">
          Current password
        </label>
        <input
          id="delete-account-password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="mt-1 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-destructive"
        />
      </div>
      <Button type="submit" variant="destructive" disabled={submitting}>
        {submitting ? "Deleting account…" : "Delete account permanently"}
      </Button>
    </form>
  );
}
