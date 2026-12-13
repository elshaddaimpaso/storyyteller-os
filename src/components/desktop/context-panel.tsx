import { GlassCard } from "@/components/ui/glass-card";

export function ContextPanel() {
  return (
    <GlassCard className="hidden w-72 shrink-0 flex-col xl:flex">
      <div className="flex h-14 items-center border-b border-white/5 px-4">
        <h2 className="text-[13px] font-semibold tracking-tight">Focus</h2>
      </div>
      
      <div className="space-y-8 overflow-y-auto p-4 custom-scrollbar">
        <section>
          <h3 className="mb-2 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground/70">
            Today
          </h3>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Contextual details for the page you&apos;re viewing will appear here
            as modules are refined.
          </p>
        </section>
        <section>
          <h3 className="mb-2 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground/70">
            Shortcuts
          </h3>
          <dl className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">App launcher</dt>
              <dd className="font-mono text-[10.5px] text-muted-foreground/80 bg-white/5 px-1.5 py-0.5 rounded">
                ⌘K
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">Notifications</dt>
              <dd className="font-mono text-[10.5px] text-muted-foreground/80 bg-white/5 px-1.5 py-0.5 rounded">
                ⌘⇧N
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </GlassCard>
  );
}