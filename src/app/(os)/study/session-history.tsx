import { StudySession } from "@/lib/schemas/study";
import { GlassCard } from "@/components/ui/glass-card";

export function SessionHistory({ sessions }: { sessions: StudySession[] }) {
  if (sessions.length === 0) return null;

  return (
    <GlassCard className="p-5">
      <h2 className="text-sm font-semibold tracking-tight mb-4">Recent Sessions</h2>
      <ul className="divide-y divide-white/5">
        {sessions.slice(0, 5).map(s => (
          <li key={s.id} className="flex justify-between items-center py-2 text-sm">
            <div>
              <p className="font-medium">{s.subject}</p>
              <p className="text-xs text-muted-foreground">{s.topic || "General"}</p>
            </div>
            <div className="text-right">
              <p className="font-mono text-xs">{s.duration_minutes} mins</p>
              <p className="text-[10px] text-muted-foreground">{new Date(s.start_time).toLocaleDateString()}</p>
            </div>
          </li>
        ))}
      </ul>
    </GlassCard>
  );
}