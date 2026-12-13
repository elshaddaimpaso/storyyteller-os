import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { updatePassword } from "../actions";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="space-y-2 text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-white">
          Set New Password
        </h1>
        <p className="text-sm text-zinc-400">
          Your new password must be different from previous ones.
        </p>
      </div>

      {error && (
        <p className="rounded-xl border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive text-center">
          {error}
        </p>
      )}

      <form action={updatePassword} className="space-y-5">
        <div className="space-y-1.5">
          <label htmlFor="password" className="text-xs font-medium text-zinc-300">
            New Password
          </label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-zinc-500" />
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              placeholder="Enter new password"
              className="w-full rounded-xl border border-white/10 bg-[#181a20] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-zinc-500 outline-none transition-colors focus:border-[var(--accent-primary)]"
            />
          </div>
          <p className="text-[10px] text-zinc-500 mt-1">At least 8 characters.</p>
        </div>

        <Button 
          type="submit" 
          className="w-full rounded-xl bg-[var(--accent-primary)] text-black hover:bg-[var(--accent-primary)]/90 h-11 text-sm font-semibold"
        >
          Update Password
        </Button>
      </form>
    </div>
  );
}