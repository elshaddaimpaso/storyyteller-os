"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { LoaderCircle, MapPin, Settings2 } from "lucide-react";
import { DashboardWidgetCard } from "@/components/ui/dashboard-widget-card";
import { WeatherIcon } from "@/components/ui/weather-icon";
import { useCurrentWeather } from "@/hooks/use-current-weather";
import { weatherDescription } from "@/lib/weather";
import {
  getWeatherLocationSnapshot,
  parseWeatherLocation,
  subscribeToWeatherLocation,
} from "@/lib/weather-location";

export function WeatherWidget() {
  const savedLocation = useSyncExternalStore(
    subscribeToWeatherLocation,
    getWeatherLocationSnapshot,
    () => null
  );
  const location = useMemo(() => parseWeatherLocation(savedLocation), [savedLocation]);
  const { weather, loading, error } = useCurrentWeather(location);

  return (
    <DashboardWidgetCard
      widgetId="weather"
      className="flex h-full flex-col justify-between gap-3 p-3 md:p-5"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-tight">Weather</h2>
        <Link
          href="/settings?tab=profile#weather-location"
          aria-label="Change weather location in Profile settings"
          className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground"
        >
          <Settings2 className="size-4" />
        </Link>
      </div>

      {location ? (
        <>
          <div className="flex min-w-0 items-center gap-3">
            {weather ? (
              <>
                <WeatherIcon
                  code={weather.weather_code}
                  className="size-9 shrink-0 text-[var(--accent-primary)]"
                />
                <div className="min-w-0">
                  <p className="text-3xl font-semibold tabular-nums">
                    {Math.round(weather.temperature_2m)}°
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {weatherDescription(weather.weather_code)}
                  </p>
                </div>
              </>
            ) : loading ? (
              <>
                <LoaderCircle
                  className="size-8 shrink-0 animate-spin text-muted-foreground"
                  aria-label="Loading weather"
                />
                <p className="text-xs text-muted-foreground">
                  Loading current conditions…
                </p>
              </>
            ) : (
              <p className="text-xs text-destructive">
                {error ?? "Weather is unavailable right now."}
              </p>
            )}
          </div>

          <p className="flex min-w-0 items-center gap-1.5 truncate text-xs text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" />
            <span className="truncate">
              {location.name}
              {location.region ? `, ${location.region}` : ""}, {location.country}
            </span>
            {weather && (
              <span className="ml-auto shrink-0">
                Feels {Math.round(weather.apparent_temperature)}°
              </span>
            )}
          </p>
        </>
      ) : (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">
            Choose a city to see current weather here.
          </p>
          <Link
            href="/settings?tab=profile#weather-location"
            className="inline-block text-xs font-medium text-[var(--accent-primary)] hover:underline"
          >
            Set location in Profile →
          </Link>
        </div>
      )}

      <p className="text-[10px] text-muted-foreground/60">
        Weather by{" "}
        <a
          href="https://open-meteo.com/"
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2 hover:text-muted-foreground"
        >
          Open-Meteo
        </a>
      </p>
    </DashboardWidgetCard>
  );
}
