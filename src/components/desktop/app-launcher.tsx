"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Loader2,
  Plus,
  ArrowRight,
  FileText,
  CheckSquare,
  FolderKanban,
  GraduationCap,
} from "lucide-react";
import { useShell } from "@/stores/shell";
import { allNavItems } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { GlassCard } from "@/components/ui/glass-card";
import { globalSearch, type SearchResult } from "@/lib/queries/search";

const quickActions = [
  { id: "quick-capture", label: "Quick capture", href: "#capture", capture: true, icon: Plus },
  { id: "new-task", label: "Quick capture: task", href: "/tasks?new=true", icon: Plus },
  { id: "new-note", label: "Quick capture: note", href: "/knowledge?new=true", icon: Plus },
  { id: "settings", label: "Open Settings", href: "/settings", icon: Plus },
];

export function AppLauncher() {
  const router = useRouter();
  const open = useShell((s) => s.launcherOpen);
  const setOpen = useShell((s) => s.setLauncherOpen);
  const setCaptureOpen = useShell((s) => s.setCaptureOpen);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [resultsForQuery, setResultsForQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  // Global keydown listener for Ctrl+K / Cmd+K
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!open);
      }
      if (e.key === "Escape" && open) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  // Focus input when opened
  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => inputRef.current?.focus(), 50);
      return () => clearTimeout(timer);
    }
  }, [open]);

  // Debounced Search
  useEffect(() => {
    let cancelled = false;

    if (query.trim().length < 2) {
      const resetTimer = setTimeout(() => {
        if (cancelled) return;
        setResults([]);
        setIsSearching(false);
        setSearchError(false);
      }, 0);
      return () => {
        cancelled = true;
        clearTimeout(resetTimer);
      };
    }

    const loadingTimer = setTimeout(() => {
      if (!cancelled) {
        setSearchError(false);
        setIsSearching(true);
      }
    }, 0);

    const searchTimer = setTimeout(async () => {
      try {
        const res = await globalSearch(query);
        if (!cancelled) {
          setResults(res);
          setResultsForQuery(query);
        }
      } catch (err) {
        console.error(err);
        if (!cancelled) setSearchError(true);
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(loadingTimer);
      clearTimeout(searchTimer);
    };
  }, [query]);

  if (!open) return null;

  // Compile the list of items to render and navigate
  const navResults = query === "" 
    ? allNavItems.filter(i => i.label.toLowerCase().includes(query.toLowerCase())).slice(0, 6)
    : [];
  const actionResults = query === ""
    ? quickActions.filter(a => a.label.toLowerCase().includes(query.toLowerCase()))
    : [];
  const dbResults =
    query.trim().length >= 2 && resultsForQuery === query ? results : [];

  // FIX 1: Ensure all items have an 'id' property for the React key
  const allItems = [
    ...navResults.map(n => ({ ...n, type: 'nav' as const, id: n.href })),
    ...actionResults.map(a => ({ ...a, type: 'action' as const })),
    ...dbResults.map(d => ({ ...d, resultType: d.type, type: 'db' as const, id: `${d.type}:${d.id}` }))
  ];

  const handleSelect = (index: number) => {
    const item = allItems[index];
    if (!item) return;
    
    setOpen(false);
    setQuery("");
    setSelectedIndex(0);

    if (item.type === "action" && "capture" in item && item.capture) {
      setCaptureOpen(true);
      return;
    }
    
    if (item.type === 'nav' || item.type === 'action' || item.type === 'db') {
      router.push(item.href);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (allItems.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((i) => (i + 1) % allItems.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((i) => (i - 1 + allItems.length) % allItems.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      handleSelect(selectedIndex);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 pt-[15vh] backdrop-blur-sm"
      onClick={() => setOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
    >
      <GlassCard 
        className="w-full max-w-xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="flex items-center border-b border-white/10 px-4">
          {isSearching ? (
            <Loader2 className="size-5 animate-spin text-[var(--accent-primary)]" />
          ) : (
            <Search className="size-5 text-muted-foreground" />
          )}
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Search STORY OS (tasks, notes, projects) or type a command..."
            className="w-full bg-transparent px-3 py-4 text-sm outline-none placeholder:text-muted-foreground/50"
          />
          <kbd className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            ESC
          </kbd>
        </div>

        {/* Results Area */}
        <div className="max-h-[60vh] overflow-y-auto p-2 custom-scrollbar">
          {allItems.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              {searchError
                ? "Search is unavailable right now. Please try again."
                : query.trim().length < 2
                  ? "Type at least two characters to search."
                  : `No results found for "${query}"`}
            </div>
          ) : (
            <ul ref={listRef} className="space-y-1">
              {query === "" && (
                <>
                  {navResults.length > 0 && (
                    <li className="px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Navigation</li>
                  )}
                  {actionResults.length > 0 && (
                    <li className="px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground mt-2">Quick Actions</li>
                  )}
                </>
              )}
              {query !== "" && dbResults.length > 0 && (
                <li className="px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Search Results</li>
              )}

              {allItems.map((item, index) => {
                const isSelected = index === selectedIndex;
                
                let Icon = Search;
                let title = "";
                // FIX 2: Ensure subtitle is explicitly typed as string
                let subtitle: string = "";
                
                if (item.type === 'nav') {
                  Icon = item.icon;
                  title = item.label;
                  subtitle = item.group;
                } else if (item.type === 'action') {
                  Icon = item.icon;
                  title = item.label;
                } else if (item.type === 'db') {
                  switch (item.resultType) {
                    case "task":
                      Icon = CheckSquare;
                      break;
                    case "note":
                      Icon = FileText;
                      break;
                    case "project":
                      Icon = FolderKanban;
                      break;
                    default:
                      Icon = GraduationCap;
                  }
                  title = item.title;
                  subtitle = item.subtitle || "";
                }

                return (
                  <li key={item.id}>
                    <button
                      onClick={() => handleSelect(index)}
                      onMouseEnter={() => setSelectedIndex(index)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors",
                        isSelected 
                          ? "bg-[var(--accent-primary)]/10 text-foreground" 
                          : "text-muted-foreground hover:bg-white/5"
                      )}
                    >
                      <div className={cn(
                        "flex size-8 shrink-0 items-center justify-center rounded-md",
                        isSelected ? "bg-[var(--accent-primary)]/20 text-[var(--accent-primary)]" : "bg-white/5"
                      )}>
                        <Icon className="size-4" strokeWidth={1.75} />
                      </div>
                      <div className="flex-1 overflow-hidden">
                        <div className={cn("truncate font-medium", isSelected && "text-foreground")}>
                          {title}
                        </div>
                        {subtitle && (
                          <div className="truncate text-xs text-muted-foreground">
                            {subtitle}
                          </div>
                        )}
                      </div>
                      {isSelected && (
                        <ArrowRight className="size-4 text-[var(--accent-primary)]" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-white/10 p-2 text-center text-[10px] text-muted-foreground flex justify-center gap-4">
          <span>↑↓ to navigate</span>
          <span>↵ to select</span>
          <span>esc to close</span>
        </div>
      </GlassCard>
    </div>
  );
}