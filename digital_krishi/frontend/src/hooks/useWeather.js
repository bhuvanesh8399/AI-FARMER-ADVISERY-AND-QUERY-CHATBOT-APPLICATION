/**
 * useWeather.js
 * - fetchWeather(coords) : internal fetcher using retries and exponential backoff
 * - useWeather(coords) : React hook (returns { data, loading, error, refresh })
 *
 * Set VITE_WEATHER_API_URL in frontend/.env (example uses open-meteo by default).
 */

import { useEffect, useMemo, useState } from "react";

const DEFAULT_RETRIES = 3;
const DEFAULT_BACKOFF_MS = 500;

async function fetchWithRetry(url, opts = {}, retries = DEFAULT_RETRIES) {
  let attempt = 0;
  let lastError = null;
  while (attempt <= retries) {
    try {
      const res = await fetch(url, opts);
      if (!res.ok) {
        const txt = await res.text().catch(()=>"<no-body>");
        throw new Error(`HTTP ${res.status} - ${txt}`);
      }
      const json = await res.json();
      return json;
    } catch (err) {
      lastError = err;
      attempt++;
      if (attempt > retries) break;
      const backoff = DEFAULT_BACKOFF_MS * Math.pow(2, attempt - 1);
      await new Promise((r) => setTimeout(r, backoff));
    }
  }
  throw lastError;
}

export function buildWeatherUrl(coords) {
  // Default: open-meteo style query (no API key)
  const base = import.meta.env.VITE_WEATHER_API_URL || "https://api.open-meteo.com/v1/forecast";
  const lat = coords.lat;
  const lon = coords.lon;
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current_weather: "true",
    hourly: "temperature_2m,relativehumidity_2m,soil_moisture",
    timezone: "auto"
  });
  return `${base}?${params.toString()}`;
}

export default function useWeather(coords) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const key = useMemo(() => (coords ? `${coords.lat.toFixed(4)}:${coords.lon.toFixed(4)}` : null), [coords]);

  useEffect(() => {
    let mounted = true;
    if (!coords) {
      setData(null);
      setError(null);
      setLoading(false);
      return;
    }
    let controller = new AbortController();

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const url = buildWeatherUrl(coords);
        const json = await fetchWithRetry(url, { signal: controller.signal }, 2);
        if (!mounted) return;
        setData(json);
      } catch (err) {
        if (!mounted) return;
        setError(err);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    load();

    return () => {
      mounted = false;
      controller.abort();
    };
  }, [key]);

  const refresh = async () => {
    if (!coords) return;
    setLoading(true);
    setError(null);
    try {
      const url = buildWeatherUrl(coords);
      const json = await fetchWithRetry(url, { }, 2);
      setData(json);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  return { data, loading, error, refresh };
}
