import React, { useContext, useState } from "react";
import { LocationContext } from "../contexts/LocationContext";

export default function LocationMap() {
  const { coords, district, status, refresh, setManualLocation } = useContext(LocationContext);
  const [manualLat, setManualLat] = useState("");
  const [manualLon, setManualLon] = useState("");
  const [manualLabel, setManualLabel] = useState("");
  const [msg, setMsg] = useState(null);

  const onManualSubmit = (e) => {
    e.preventDefault();
    setMsg(null);
    const lat = parseFloat(manualLat);
    const lon = parseFloat(manualLon);
    if (!isFinite(lat) || !isFinite(lon)) {
      setMsg("Enter valid numeric latitude and longitude.");
      return;
    }
    setManualLocation(lat, lon, manualLabel || null);
    setManualLat(""); setManualLon(""); setManualLabel("");
    setMsg("Manual location set.");
    setTimeout(() => setMsg(null), 2500);
  };

  if (status === "pending") return <div className="card">Detecting location…</div>;
  if (status === "denied") return (
    <div className="card">
      <div style={{ fontWeight: 700 }}>Location disabled</div>
      <div style={{ marginTop: 8, color: "var(--muted)" }}>
        Browser location permission denied. You can enter coordinates manually.
      </div>
      <form onSubmit={onManualSubmit} style={{ marginTop: 10 }}>
        <label style={{ display: "block", marginBottom: 6 }}>
          Latitude<input value={manualLat} onChange={(e) => setManualLat(e.target.value)} className="composer-input" />
        </label>
        <label style={{ display: "block", marginBottom: 6 }}>
          Longitude<input value={manualLon} onChange={(e) => setManualLon(e.target.value)} className="composer-input" />
        </label>
        <label style={{ display: "block", marginBottom: 6 }}>
          Label (optional)<input value={manualLabel} onChange={(e) => setManualLabel(e.target.value)} className="composer-input" />
        </label>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn primary" type="submit">Set location</button>
          <button type="button" className="btn" onClick={() => { setManualLat(""); setManualLon(""); setManualLabel(""); }}>Clear</button>
        </div>
        {msg && <div style={{ marginTop: 8, color: "var(--muted)" }}>{msg}</div>}
      </form>
    </div>
  );

  if (!coords) return <div className="card">No location available.</div>;

  const mapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${coords.lon-0.05}%2C${coords.lat-0.05}%2C${coords.lon+0.05}%2C${coords.lat+0.05}&layer=mapnik&marker=${coords.lat}%2C${coords.lon}`;

  return (
    <div className="card" aria-live="polite">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontWeight: 700 }}>Current location</div>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>{district}</div>
          <div style={{ fontSize: 12, marginTop: 6 }}>Lat: {coords.lat.toFixed(4)}, Lon: {coords.lon.toFixed(4)}</div>
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn" onClick={refresh} aria-label="Refresh location">Refresh</button>
        </div>
      </div>

      <div style={{ marginTop: 12 }}>
        <iframe title="map" src={mapUrl} style={{ width: "100%", height: 300, border: "1px solid rgba(0,0,0,0.08)", borderRadius: 8 }} aria-label="Location map" />
      </div>

      <details style={{ marginTop: 12 }}>
        <summary style={{ cursor: "pointer" }}>Manual location (advanced)</summary>
        <form onSubmit={onManualSubmit} style={{ marginTop: 8 }}>
          <label style={{ display: "block", marginBottom: 6 }}>
            Latitude<input value={manualLat} onChange={(e) => setManualLat(e.target.value)} className="composer-input" />
          </label>
          <label style={{ display: "block", marginBottom: 6 }}>
            Longitude<input value={manualLon} onChange={(e) => setManualLon(e.target.value)} className="composer-input" />
          </label>
          <label style={{ display: "block", marginBottom: 6 }}>
            Label (optional)<input value={manualLabel} onChange={(e) => setManualLabel(e.target.value)} className="composer-input" />
          </label>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn primary" type="submit">Set location</button>
            <button type="button" className="btn" onClick={() => { setManualLat(""); setManualLon(""); setManualLabel(""); }}>Clear</button>
          </div>
        </form>
      </details>
    </div>
  );
}
