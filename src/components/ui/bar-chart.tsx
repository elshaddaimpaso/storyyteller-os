import { cn } from "@/lib/utils";
import type { Accent } from "./stat-card";
import { accentBg } from "./stat-card";

export type BarSeries = {
  key: string;
  label: string;
  accent: Accent;
};

export function BarChart({
  data,
  series,
  height = 120,
  emptyHint = "No data yet.",
}: {
  data: { label: string; values: Record<string, number> }[];
  series: BarSeries[];
  height?: number;
  emptyHint?: string;
}) {
  const max = Math.max(
    1,
    ...data.flatMap((d) => series.map((s) => d.values[s.key] ?? 0))
  );

  const isEmpty = data.every((d) =>
    series.every((s) => (d.values[s.key] ?? 0) === 0)
  );

  if (isEmpty) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
        <p className="text-xs text-muted-foreground">{emptyHint}</p>
      </div>
    );
  }

  return (
    <div>
      <div
        className="flex items-end justify-between gap-3"
        style={{ height }}
      >
        {data.map((d) => (
          <div
            key={d.label}
            className="flex flex-1 flex-col items-center justify-end gap-2"
          >
            <div
              className="flex w-full items-end justify-center gap-1"
              style={{ height: "100%" }}
            >
              {series.map((s) => {
                const v = d.values[s.key] ?? 0;
                const h = (v / max) * 100;
                return (
                  <div
                    key={s.key}
                    className={cn(
                      "w-3 rounded-t-md transition-all duration-500 sm:w-4",
                      accentBg[s.accent]
                    )}
                    style={{ height: `${h}%`, minHeight: v > 0 ? 3 : 0 }}
                    title={`${s.label}: ${v}`}
                    aria-label={`${s.label}: ${v}`}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-end justify-between gap-3">
        {data.map((d) => (
          <span
            key={d.label}
            className="flex-1 text-center text-[10px] tabular-nums text-muted-foreground"
          >
            {d.label}
          </span>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-[10.5px] text-muted-foreground">
        {series.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5">
            <span className={cn("size-2 rounded-sm", accentBg[s.accent])} />
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}