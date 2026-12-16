"use client";

import { useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
import { LoaderCircle, MapPin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import {
  getWeatherLocationSnapshot,
  parseWeatherLocation,
  saveWeatherLocation,
  subscribeToWeatherLocation,
  type WeatherLocation,
} from "@/lib/weather-location";

type GeocodingResult = {
  id: number;
  name: string;
  admin1?: string;
  country: string;
  latitude: number;
  longitude: number;
};

function isGeocodingResult(value: unknown): value is GeocodingResult {
  if (!value || typeof value !== "object") return false;
  const result = value as Partial<GeocodingResult>;
  return (
    typeof result.id === "number" &&
    typeof result.name === "string" &&
    typeof result.country === "string" &&
    typeof result.latitude === "number" &&
    Number.isFinite(result.latitude) &&
    result.latitude >= -90 &&
    result.latitude <= 90 &&
    typeof result.longitude === "number" &&
    Number.isFinite(result.longitude) &&
    result.longitude >= -180 &&
    result.longitude <= 180
  );
}

export function WeatherLocationSettings() {
  const savedLocation = useSyncExternalStore(
    subscribeToWeatherLocation,
    getWeatherLocationSnapshot,
    () => null
  );
  const location = useMemo(
    () => parseWeatherLocation(savedLocation),
    [savedLocation]
  );
  const [editing, setEditing] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeocodingResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function searchCity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const city = query.trim();
    if (city.length < 2) {
      setError("Enter at least two characters to search.");
      return;
    }

    setSearching(true);
    setError(null);
    setResults([]);
    try {
      const params = new URLSearchParams({
        name: city,
        count: "5",
        language: "en",
        format: "json",
      });
      const response = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`
      );
      if (!response.ok) {
        throw new Error(`Location service returned HTTP ${response.status}.`);
      }
      const payload: { results?: unknown[] } = await response.json();
      const matches = (payload.results ?? []).filter(isGeocodingResult);
      if (matches.length === 0) {
        setError("No matching cities found. Try another spelling.");
        return;
      }
      setResults(matches);
    } catch (searchError) {
      console.error("Could not search for a weather location.", searchError);
      setError("City search is unavailable right now.");
    } finally {
      setSearching(false);
    }
  }

  function chooseLocation(result: GeocodingResult) {
    const nextLocation: WeatherLocation = {
      name: result.name,
      region: result.admin1 ?? null,
      country: result.country,
      latitude: result.latitude,
      longitude: result.longitude,
    };
    try {
      saveWeatherLocation(nextLocation);
      setEditing(false);
      setQuery("");
      setResults([]);
      setError(null);
    } catch (saveError) {
      console.error("Could not save the weather location.", saveError);
      setError("The city was found, but its location could not be saved.");
    }
  }

  return (
    <div id="weather-location">
      <GlassCard className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">Weather location</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Choose the city shown in your weather widget.
            </p>
          </div>
          {location && !editing && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="border-white/10"
              onClick={() => {
                setQuery(location.name);
                setEditing(true);
                setError(null);
              }}
            >
              Change
            </Button>
          )}
        </div>

        {location && !editing ? (
          <p className="flex items-center gap-2 text-sm">
            <MapPin className="size-4 text-[var(--accent-primary)]" />
            <span>
              {location.name}
              {location.region ? `, ${location.region}` : ""}, {location.country}
            </span>
          </p>
        ) : (
          <div className="space-y-3">
            <form onSubmit={searchCity} className="flex gap-2">
              <label htmlFor="weather-city-search" className="sr-only">
                Search for a city
              </label>
              <input
                id="weather-city-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search city"
                className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm outline-none placeholder:text-muted-foreground/60 focus:border-[var(--accent-primary)]"
              />
              <Button
                type="submit"
                variant="outline"
                size="icon"
                className="shrink-0 border-white/10"
                aria-label="Search cities"
                disabled={searching}
              >
                {searching ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : (
                  <Search className="size-4" />
                )}
              </Button>
            </form>

            {location && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setEditing(false);
                  setError(null);
                  setResults([]);
                }}
              >
                Cancel
              </Button>
            )}

            {results.length > 0 && (
              <ul className="max-h-48 space-y-1 overflow-y-auto">
                {results.map((result) => (
                  <li key={result.id}>
                    <button
                      type="button"
                      onClick={() => chooseLocation(result)}
                      className="flex w-full items-start gap-2 rounded-lg p-2 text-left text-sm hover:bg-white/5"
                    >
                      <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                      <span className="min-w-0">
                        <span className="block truncate">{result.name}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {[result.admin1, result.country].filter(Boolean).join(", ")}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {error && <p className="text-xs text-destructive">{error}</p>}
        <p className="text-[11px] text-muted-foreground">
          The selected city is saved in this browser. No precise location access is used.
        </p>
      </GlassCard>
    </div>
  );
}
