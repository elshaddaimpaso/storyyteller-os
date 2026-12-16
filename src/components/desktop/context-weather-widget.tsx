"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { LoaderCircle, Wind } from "lucide-react";
import { WeatherIcon } from "@/components/ui/weather-icon";
import { useCurrentWeather } from "@/hooks/use-current-weather";
import { weatherDescription } from "@/lib/weather";
import {
  getWeatherLocationSnapshot,
  parseWeatherLocation,
  subscribeToWeatherLocation,
} from "@/lib/weather-location";

export function ContextWeatherWidget() {
  const savedLocation = useSyncExternalStore(
    subscribeToWeatherLocation,
    getWeatherLocationSnapshot,
    () => null
  );
  const location = useMemo(() => parseWeatherLocation(savedLocation), [savedLocation]);
  const { weather, loading: loadingWeather, error } = useCurrentWeather(location);

  return (
    <section aria-labelledby="context-weather-heading">
      <div className="mb-3 flex items-center justify-between">
        <h3
          id="context-weather-heading"
          className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground/70"
        >
          Weather
        </h3>
        <Link
          href="/settings?tab=profile#weather-location"
          className="text-[11px] text-muted-foreground hover:text-foreground"
        >
          {location ? "Change" : "Set location"}
        </Link>
      </div>

      {location ? (
        <div className="rounded-lg border border-white/5 bg-white/[0.03] p-3">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <p className="truncate text-xs font-medium">
                {location.name}
                {location.region ? `, ${location.region}` : ""}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                {location.country}
              </p>
            </div>
            {loadingWeather ? (
              <LoaderCircle
                className="size-5 animate-spin text-muted-foreground"
                aria-label="Loading weather"
              />
            ) : weather ? (
              <div className="flex items-center gap-2">
                <WeatherIcon code={weather.weather_code} />
                <span className="text-2xl font-medium tabular-nums">
                  {Math.round(weather.temperature_2m)}°
                </span>
              </div>
            ) : (
              <Wind className="size-5 text-muted-foreground" aria-hidden="true" />
            )}
          </div>
          {weather && (
            <p className="mt-2 text-[11px] text-muted-foreground">
              {weatherDescription(weather.weather_code)}
              {" · Feels like "}
              {Math.round(weather.apparent_temperature)}°
            </p>
          )}
          {loadingWeather && (
            <p className="mt-2 text-[11px] text-muted-foreground">Updating conditions…</p>
          )}
          {error && <p className="mt-2 text-[11px] text-destructive">{error}</p>}
        </div>
      ) : (
        <div className="rounded-lg border border-white/5 bg-white/[0.03] p-3">
          {!error && (
            <p className="text-[11px] text-muted-foreground">
              Choose a city in your profile settings to see its weather here.
            </p>
          )}
          {error && <p className="text-[11px] text-destructive">{error}</p>}
        </div>
      )}

      <p className="mt-2 text-[10px] text-muted-foreground/60">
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
    </section>
  );
}
