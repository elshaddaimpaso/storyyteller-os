"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Clock3, CloudSun, LoaderCircle } from "lucide-react";
import { WeatherIcon } from "@/components/ui/weather-icon";
import { DashboardWidgetCard } from "@/components/ui/dashboard-widget-card";
import { useCurrentWeather } from "@/hooks/use-current-weather";
import { weatherDescription } from "@/lib/weather";
import {
  getWeatherLocationSnapshot,
  parseWeatherLocation,
  subscribeToWeatherLocation,
} from "@/lib/weather-location";

export function CurrentTimeWidget() {
  const [now, setNow] = useState<Date | null>(null);
  const savedLocation = useSyncExternalStore(
    subscribeToWeatherLocation,
    getWeatherLocationSnapshot,
    () => null
  );
  const location = useMemo(() => parseWeatherLocation(savedLocation), [savedLocation]);
  const { weather, loading, error } = useCurrentWeather(location);

  useEffect(() => {
    const updateTime = () => setNow(new Date());
    updateTime();
    const interval = window.setInterval(updateTime, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const timeZone =
    typeof Intl !== "undefined"
      ? Intl.DateTimeFormat().resolvedOptions().timeZone
      : "";

  return (
    <DashboardWidgetCard
      widgetId="current-time"
      className="aspect-square min-w-0 flex flex-col justify-between p-3 md:p-5"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold tracking-tight md:text-sm">Current time</h2>
        <Clock3 className="size-4 text-muted-foreground" aria-hidden />
      </div>
      <div className="mt-2 md:mt-5">
        <p
          className="font-mono text-[clamp(1rem,4.5vw,2.25rem)] font-semibold tabular-nums tracking-tight sm:text-[clamp(1.5rem,4vw,2.25rem)]"
          aria-live="off"
        >
          {now?.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }) ?? "--:--:--"}
        </p>
        <p className="mt-1 text-[9px] text-muted-foreground md:mt-2 md:text-xs">
          {now
            ? now.toLocaleDateString([], {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric",
              })
            : " "}
        </p>
        {now && timeZone && (
          <p className="mt-1 hidden text-[10px] text-muted-foreground md:block">{timeZone}</p>
        )}
        {location ? (
          <div
            className="mt-2 flex min-w-0 items-center gap-1 text-[9px] text-muted-foreground md:mt-3 md:gap-1.5 md:text-[11px]"
            aria-live="polite"
          >
            {weather ? (
              <>
                <WeatherIcon
                  code={weather.weather_code}
                  className="size-3.5 shrink-0 text-[var(--accent-primary)] md:size-4"
                />
                <span className="shrink-0 font-medium text-foreground">
                  {Math.round(weather.temperature_2m)}°
                </span>
                <span className="min-w-0 truncate">
                  {weatherDescription(weather.weather_code)} · {location.name}
                </span>
              </>
            ) : loading ? (
              <>
                <LoaderCircle className="size-3.5 shrink-0 animate-spin md:size-4" />
                <span className="truncate">Loading {location.name} weather…</span>
              </>
            ) : (
              <span className="truncate">
                {error ?? `Weather for ${location.name} is unavailable.`}
              </span>
            )}
          </div>
        ) : (
          <Link
            href="/settings?tab=profile#weather-location"
            className="mt-2 flex items-center gap-1 text-[9px] text-muted-foreground hover:text-foreground md:mt-3 md:text-[11px]"
          >
            <CloudSun className="size-3.5 shrink-0 text-[var(--accent-primary)] md:size-4" />
            Set weather location
          </Link>
        )}
      </div>
    </DashboardWidgetCard>
  );
}
