"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { navGroups } from "@/lib/nav";
import { cn } from "@/lib/utils";

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden text-foreground"
        aria-label="Open navigation"
        onClick={() => setOpen(true)}
      >
        <Menu className="size-5" strokeWidth={1.75} />
      </Button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-64 p-0 border-r-white/10 bg-background/80 backdrop-blur-xl">
          <SheetHeader className="border-b border-white/5 p-4">
            <SheetTitle className="soma-wordmark text-sm" aria-label="SOMA">
              SO<span>MA</span>
            </SheetTitle>
          </SheetHeader>
          <nav className="flex flex-col gap-6 overflow-y-auto p-3 text-sm">
            {navGroups.map((group) => (
              <div key={group.label}>
                <div className="mb-1.5 px-2.5 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground/70">
                  {group.label}
                </div>
                <ul className="space-y-0.5">
                  {group.items.map((item) => {
                    const active =
                      pathname === item.href ||
                      pathname.startsWith(item.href + "/");
                    const Icon = item.icon;
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => setOpen(false)}
                          className={cn(
                            "group relative flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13.5px] transition-colors",
                            active
                              ? "bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]"
                              : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                          )}
                        >
                          {active && (
                            <span
                              aria-hidden
                              className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-[var(--accent-primary)]"
                            />
                          )}
                          <Icon
                            className="size-4 shrink-0"
                            strokeWidth={active ? 2 : 1.75}
                          />
                          <span className={active ? "font-medium" : ""}>
                            {item.label}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </SheetContent>
      </Sheet>
    </>
  );
}