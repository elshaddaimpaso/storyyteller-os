export function ContextPanel() {
  return (
    <aside className="hidden w-72 shrink-0 border-l bg-background xl:flex xl:flex-col">
      <div className="space-y-6 overflow-y-auto p-4 text-sm">
        <section>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Today&apos;s priorities
          </h2>
          <p className="text-xs text-muted-foreground">
            No priorities yet. Task module arrives in Milestone 3.
          </p>
        </section>
        <section>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Upcoming
          </h2>
          <p className="text-xs text-muted-foreground">
            Calendar module arrives in Milestone 3.
          </p>
        </section>
        <section>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Reminders
          </h2>
          <p className="text-xs text-muted-foreground">
            Notifications module arrives in Milestone 5.
          </p>
        </section>
      </div>
    </aside>
  );
}