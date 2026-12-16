import type { WeatherLocation } from "./weather-location";

export type CurrentWeather = {
  temperature_2m: number;
  apparent_temperature: number;
  weather_code: number;
};

type WeatherCacheEntry = {
  expiresAt: number;
  request: Promise<CurrentWeather>;
};

const WEATHER_CACHE_TTL_MS = 5 * 60 * 1000;
const weatherCache = new Map<string, WeatherCacheEntry>();

export async function fetchCurrentWeather(
  location: Pick<WeatherLocation, "latitude" | "longitude">
): Promise<CurrentWeather> {
  const key = `${location.latitude},${location.longitude}`;
  const cached = weatherCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.request;

  const params = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    current: "temperature_2m,apparent_temperature,weather_code",
    timezone: "auto",
  });
  const request = fetch(
    `https://api.open-meteo.com/v1/forecast?${params.toString()}`
  ).then(async (response) => {
    if (!response.ok) {
      throw new Error(`Weather service returned HTTP ${response.status}.`);
    }

    const payload: unknown = await response.json();
    if (!payload || typeof payload !== "object" || !("current" in payload)) {
      throw new Error("Weather service returned an unexpected response.");
    }

    const current = payload.current;
    if (
      !current ||
      typeof current !== "object" ||
      !("temperature_2m" in current) ||
      !("apparent_temperature" in current) ||
      !("weather_code" in current) ||
      typeof current.temperature_2m !== "number" ||
      typeof current.apparent_temperature !== "number" ||
      typeof current.weather_code !== "number" ||
      !Number.isFinite(current.temperature_2m) ||
      !Number.isFinite(current.apparent_temperature) ||
      !Number.isFinite(current.weather_code)
    ) {
      throw new Error("Weather service returned an unexpected response.");
    }

    return {
      temperature_2m: current.temperature_2m,
      apparent_temperature: current.apparent_temperature,
      weather_code: current.weather_code,
    };
  });
  const entry = {
    expiresAt: Date.now() + WEATHER_CACHE_TTL_MS,
    request,
  };
  weatherCache.set(key, entry);

  try {
    return await request;
  } catch (error) {
    if (weatherCache.get(key) === entry) weatherCache.delete(key);
    throw error;
  }
}

export function weatherDescription(code: number) {
  if (code === 0) return "Clear sky";
  if (code === 1) return "Mostly clear";
  if (code === 2) return "Partly cloudy";
  if (code === 3) return "Overcast";
  if (code === 45 || code === 48) return "Fog";
  if (code >= 51 && code <= 57) return "Drizzle";
  if (code >= 61 && code <= 67) return "Rain";
  if (code >= 71 && code <= 77) return "Snow";
  if (code >= 80 && code <= 82) return "Rain showers";
  if (code === 85 || code === 86) return "Snow showers";
  if (code >= 95) return "Thunderstorm";
  return "Current conditions";
}
