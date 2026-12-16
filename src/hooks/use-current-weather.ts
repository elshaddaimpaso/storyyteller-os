"use client";

import { useEffect, useState } from "react";
import { fetchCurrentWeather, type CurrentWeather } from "@/lib/weather";
import type { WeatherLocation } from "@/lib/weather-location";

type WeatherState = {
  key: string;
  weather: CurrentWeather | null;
  loading: boolean;
  error: string | null;
};

const WEATHER_REFRESH_INTERVAL_MS = 10 * 60 * 1000;

export function useCurrentWeather(
  location: Pick<WeatherLocation, "latitude" | "longitude"> | null
) {
  const latitude = location?.latitude ?? null;
  const longitude = location?.longitude ?? null;
  const key =
    latitude === null || longitude === null
      ? null
      : `${latitude},${longitude}`;
  const [state, setState] = useState<WeatherState | null>(null);

  useEffect(() => {
    if (latitude === null || longitude === null) return;
    let active = true;
    const weatherLatitude = latitude;
    const weatherLongitude = longitude;
    const requestKey = `${weatherLatitude},${weatherLongitude}`;

    async function loadWeather() {
      setState((current) => ({
        key: requestKey,
        weather: current?.key === requestKey ? current.weather : null,
        loading: true,
        error: null,
      }));
      try {
        const weather = await fetchCurrentWeather({
          latitude: weatherLatitude,
          longitude: weatherLongitude,
        });
        if (active) {
          setState({ key: requestKey, weather, loading: false, error: null });
        }
      } catch (error) {
        if (active) {
          console.error("Could not load weather.", error);
          setState({
            key: requestKey,
            weather: null,
            loading: false,
            error: "Weather is unavailable right now.",
          });
        }
      }
    }

    void loadWeather();
    const interval = window.setInterval(
      () => void loadWeather(),
      WEATHER_REFRESH_INTERVAL_MS
    );
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [latitude, longitude]);

  if (!key) return { weather: null, loading: false, error: null };
  if (state?.key !== key) {
    return { weather: null, loading: true, error: null };
  }
  return {
    weather: state.weather,
    loading: state.loading,
    error: state.error,
  };
}
