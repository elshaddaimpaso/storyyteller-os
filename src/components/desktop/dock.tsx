"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { dockItems } from "@/lib/nav";

export function Dock() {
  const pathname = usePathname();

  return (
    <footer className="hidden h-14 items-center justify-center border-t bg-background/80 backdrop-blur md:flex">
      <ul className="flex items-center gap-1">
        {dockItems.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-label={item.label}
                title={item.label}
                className={cn(
                  "flex size-10 items-center justify-center rounded-lg transition-colors",
                  active ? "bg-accent text-accent-foreground" : "hover:bg-accent/50"
                )}
              >
                <Icon className="size-5" />
              </Link>
            </li>
          );
        })}
      </ul>
    </footer>
  );
}