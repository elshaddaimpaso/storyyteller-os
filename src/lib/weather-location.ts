export const WEATHER_LOCATION_KEY = "story-os-weather-location";
export const WEATHER_LOCATION_EVENT = "story-os-weather-location-change";

export type WeatherLocation = {
  name: string;
  region: string | null;
  country: string;
  latitude: number;
  longitude: number;
};

export function isWeatherLocation(value: unknown): value is WeatherLocation {
  if (!value || typeof value !== "object") return false;
  const location = value as Partial<WeatherLocation>;
  return (
    typeof location.name === "string" &&
    typeof location.country === "string" &&
    typeof location.latitude === "number" &&
    Number.isFinite(location.latitude) &&
    location.latitude >= -90 &&
    location.latitude <= 90 &&
    typeof location.longitude === "number" &&
    Number.isFinite(location.longitude) &&
    location.longitude >= -180 &&
    location.longitude <= 180 &&
    (typeof location.region === "string" || location.region === null)
  );
}

export function parseWeatherLocation(value: string | null): WeatherLocation | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    return isWeatherLocation(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function subscribeToWeatherLocation(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(WEATHER_LOCATION_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(WEATHER_LOCATION_EVENT, callback);
  };
}

export function getWeatherLocationSnapshot() {
  try {
    return window.localStorage.getItem(WEATHER_LOCATION_KEY);
  } catch {
    return null;
  }
}

export function saveWeatherLocation(location: WeatherLocation) {
  window.localStorage.setItem(WEATHER_LOCATION_KEY, JSON.stringify(location));
  window.dispatchEvent(new Event(WEATHER_LOCATION_EVENT));
}
