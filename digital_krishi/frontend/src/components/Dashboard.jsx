import React, { Suspense, lazy } from "react";
const LocationMap = lazy(() => import("./LocationMap"));
const WeatherWidget = lazy(() => import("./WeatherWidget"));

export default function Dashboard() {
  return (
    <div className="grid container">
      <div className="card">
        <h3>Field Overview</h3>
        <p>Quick local snapshot based on your location.</p>
        <Suspense fallback={<div className="card">Loading map…</div>}><LocationMap /></Suspense>
      </div>

      <div className="card">
        <h3>Weather</h3>
        <Suspense fallback={<div className="card">Loading weather…</div>}><WeatherWidget /></Suspense>
      </div>

      <div className="card">
        <h3>Quick Actions</h3>
        <ul>
          <li>Ask the assistant about planting</li>
          <li>Diagnose from photo</li>
          <li>Export field report</li>
        </ul>
      </div>
    </div>
  );
}
