import React, { useContext } from "react";
import { LocationContext } from "../contexts/LocationContext";
import useWeather from "../hooks/useWeather";

function prettyTemp(t) {
  if (t == null) return "—";
  return `${Math.round(t)}°C`;
}

export default function WeatherWidget() {
  const { coords } = useContext(LocationContext);
  const { data, loading, error, refresh } = useWeather(coords || null);

  if (!coords) return <div className="card">Weather: location required</div>;
  if (loading) return <div className="card">Loading weather…</div>;
  if (error) return <div className="card">Weather error: {error.message || error.toString()}</div>;

  const current = data?.current_weather ?? null;
  const hourly = data?.hourly ?? null;
  const timezone = data?.timezone ?? "";

  const temp = current?.temperature ?? (hourly?.temperature_2m ? hourly.temperature_2m[0] : null);
  const wind = current?.windspeed ?? (hourly?.windspeed_10m ? hourly.windspeed_10m[0] : null);
  const humidity = hourly?.relativehumidity_2m ? hourly.relativehumidity_2m[0] : null;

  return (
    <div className="card" aria-live="polite">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontWeight: 700 }}>Local Weather</div>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>Auto-updates based on your location</div>
        </div>
        <div>
          <button className="btn" onClick={refresh}>Refresh</button>
        </div>
      </div>

      <div style={{ marginTop: 12, display: "flex", gap: 12, alignItems: "center" }}>
        <div style={{ fontSize: 28, fontWeight: 700 }}>{prettyTemp(temp)}</div>
        <div>
          <div style={{ fontSize: 14 }}>Wind: {wind ?? "—"} km/h</div>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>Humidity: {humidity ?? "—"}%</div>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>{timezone ? `Timezone: ${timezone}` : ""}</div>
        </div>
      </div>

      <div style={{ marginTop: 10, fontSize: 13, color: "var(--muted)" }}>
        Data source: {import.meta.env.VITE_WEATHER_API_URL || "open-meteo.org (default)"}
      </div>
    </div>
  );
}
