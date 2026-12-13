import Link from "next/link";
import { Mail, Lock, Eye, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signIn } from "../actions";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  const { error, message } = await searchParams;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="space-y-2 text-center">
        <p className="text-[10.5px] font-medium uppercase tracking-[0.14em] text-zinc-400">
          Welcome Back
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-white">
          Sign In To Continue
        </h1>
        <p className="text-sm text-zinc-400">
          Enter your credentials to access your account.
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

      <form action={signIn} className="space-y-5">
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

        <div className="space-y-1.5">
          <label htmlFor="password" className="text-xs font-medium text-zinc-300">
            Password
          </label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-zinc-500" />
            <input
              id="password"
              name="password"
              type="password"
              required
              placeholder="Enter your password"
              className="w-full rounded-xl border border-white/10 bg-[#181a20] pl-10 pr-10 py-2.5 text-sm text-white placeholder:text-zinc-500 outline-none transition-colors focus:border-[var(--accent-primary)]"
            />
            <button type="button" className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white">
              <Eye className="size-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs">
          <label className="flex items-center gap-2 cursor-pointer text-zinc-400 hover:text-white">
            <input type="checkbox" className="rounded border-white/20 bg-black/20 text-[var(--accent-primary)] focus:ring-[var(--accent-primary)]" />
            Remember Me
          </label>
          <Link href="/forgot-password" className="font-medium text-zinc-400 hover:text-[var(--accent-primary)] transition-colors">
            Forgot Password?
          </Link>
        </div>

        <Button 
          type="submit" 
          className="w-full rounded-xl bg-[var(--accent-primary)] text-black hover:bg-[var(--accent-primary)]/90 h-11 text-sm font-semibold group"
        >
          Sign In
          <ArrowRight className="size-4 ml-2 transition-transform group-hover:translate-x-1" />
        </Button>
      </form>

      <p className="text-center text-xs text-zinc-400 mt-6">
        Don&apos;t have an account?{" "}
        <Link href="/sign-up" className="font-medium text-white hover:underline">
          Create Account
        </Link>
      </p>
    </div>
  );
}