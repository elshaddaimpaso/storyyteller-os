"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { dockItems } from "@/lib/nav";

export function Dock() {
  const pathname = usePathname();

  return (
    <footer className="hidden h-16 items-center justify-center border-t bg-background/60 backdrop-blur md:flex">
      <ul className="flex items-end gap-2">
        {dockItems.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          return (
            <li key={item.href} className="flex flex-col items-center gap-1">
              <Link
                href={item.href}
                aria-label={item.label}
                title={item.label}
                className={cn(
                  "flex size-10 items-center justify-center rounded-xl transition-all duration-200",
                  active
                    ? "bg-accent text-accent-blue shadow-soft"
                    : "text-muted-foreground hover:-translate-y-0.5 hover:bg-accent hover:text-foreground hover:shadow-soft"
                )}
              >
                <Icon
                  className="size-[18px]"
                  strokeWidth={active ? 2 : 1.75}
                />
              </Link>
              <span
                className={cn(
                  "size-1 rounded-full transition-colors",
                  active ? "bg-accent-blue" : "bg-transparent"
                )}
              />
            </li>
          );
        })}
      </ul>
    </footer>
  );
}