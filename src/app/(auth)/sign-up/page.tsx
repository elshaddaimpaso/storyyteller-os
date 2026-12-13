import Link from "next/link";
import { User, Mail, Lock, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signUp } from "../actions";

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
          Get Started
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-white">
          Create Account
        </h1>
        <p className="text-sm text-zinc-400">
          One private account. One owner.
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

      <form action={signUp} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="display_name" className="text-xs font-medium text-zinc-300">
            Full Name
          </label>
          <div className="relative">
            <User className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-zinc-500" />
            <input
              id="display_name"
              name="display_name"
              type="text"
              required
              placeholder="John Doe"
              className="w-full rounded-xl border border-white/10 bg-[#181a20] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-zinc-500 outline-none transition-colors focus:border-[var(--accent-primary)]"
            />
          </div>
        </div>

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
              minLength={8}
              placeholder="Create a password"
              className="w-full rounded-xl border border-white/10 bg-[#181a20] pl-10 pr-10 py-2.5 text-sm text-white placeholder:text-zinc-500 outline-none transition-colors focus:border-[var(--accent-primary)]"
            />
          </div>
          <p className="text-[10px] text-zinc-500">At least 8 characters.</p>
        </div>

        <Button 
          type="submit" 
          className="w-full rounded-xl bg-[var(--accent-primary)] text-black hover:bg-[var(--accent-primary)]/90 h-11 text-sm font-semibold group mt-2"
        >
          Create Account
          <ArrowRight className="size-4 ml-2 transition-transform group-hover:translate-x-1" />
        </Button>
      </form>

      <p className="text-center text-xs text-zinc-400 mt-6">
        Already have an account?{" "}
        <Link href="/sign-in" className="font-medium text-white hover:underline">
          Sign In
        </Link>
      </p>
    </div>
  );
}