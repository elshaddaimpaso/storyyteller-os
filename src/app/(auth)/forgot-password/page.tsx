import Link from "next/link";
import { Mail, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { resetPassword } from "../actions";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  const { error, message } = await searchParams;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="space-y-2 text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-white">
          Reset Password
        </h1>
        <p className="text-sm text-zinc-400">
          Enter your email and we&apos;ll send you a recovery link.
        </p>
      </div>

      {error && (
        <p className="rounded-xl border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive text-center">
          {error}
        </p>
      )}
      {message && (
        <p className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-zinc-300 text-center">
          {message}
        </p>
      )}

      <form action={resetPassword} className="space-y-5">
        <div className="space-y-1.5">
          <label htmlFor="email" className="text-xs font-medium text-zinc-300">
            Email Address
          </label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-zinc-500" />
            <input
              id="email"
              name="email"
              type="email"
              required
              placeholder="example@email.com"
              className="w-full rounded-xl border border-white/10 bg-[#181a20] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-zinc-500 outline-none transition-colors focus:border-[var(--accent-primary)]"
            />
          </div>
        </div>

        <Button 
          type="submit" 
          className="w-full rounded-xl bg-[var(--accent-primary)] text-black hover:bg-[var(--accent-primary)]/90 h-11 text-sm font-semibold"
        >
          Send Reset Link
        </Button>
      </form>

      <div className="text-center mt-6">
        <Link href="/sign-in" className="inline-flex items-center text-xs font-medium text-zinc-400 hover:text-white transition-colors">
          <ArrowLeft className="size-3 mr-2" />
          Back to Sign In
        </Link>
      </div>
    </div>
  );
}