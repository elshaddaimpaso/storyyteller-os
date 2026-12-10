export function ContextPanel() {
  return (
    <aside className="hidden w-72 shrink-0 border-l bg-background xl:flex xl:flex-col">
      <div className="space-y-8 overflow-y-auto p-5 pt-4">
        <section>
          <h2 className="mb-2 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground/70">
            Focus
          </h2>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Contextual details for the page you&apos;re viewing will appear here
            as modules are refined.
          </p>
        </section>
        <section>
          <h2 className="mb-2 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground/70">
            Shortcuts
          </h2>
          <dl className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">App launcher</dt>
              <dd className="font-mono text-[10.5px] text-muted-foreground/80">
                ⌘K
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">Notifications</dt>
              <dd className="font-mono text-[10.5px] text-muted-foreground/80">
                ⌘⇧N
              </dd>
            </div>
          </dl>
        </section>
        <section>
          <h2 className="mb-2 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground/70">
            Data policy
          </h2>
          <p className="text-xs leading-relaxed text-muted-foreground">
            All records are private to you and enforced by row-level security.
          </p>
        </section>
      </div>
    </aside>
  );
}