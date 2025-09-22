import React, { createContext, useState, useEffect } from "react";
import { getCurrentPositionSafe } from "../hooks/useLocation";

/**
 * LocationContext
 * Provides { coords, district, status, setManualLocation, refresh }
 * status: "idle" | "pending" | "granted" | "denied" | "error"
 */
export const LocationContext = createContext();

export default function LocationProvider({ children }) {
  const [coords, setCoords] = useState(null);
  const [district, setDistrict] = useState(null);
  const [status, setStatus] = useState("idle"); // pending/granted/denied/error

  useEffect(() => {
    // Try auto-detect on mount
    let mounted = true;
    async function detect() {
      setStatus("pending");
      try {
        const p = await getCurrentPositionSafe();
        if (!mounted) return;
        if (p && p.coords) {
          setCoords({ lat: p.coords.latitude, lon: p.coords.longitude });
          setStatus("granted");
          // reverse-geocode placeholder: setDistrict -> real service required
          setDistrict(`Lat:${p.coords.latitude.toFixed(3)}, Lon:${p.coords.longitude.toFixed(3)}`);
        } else {
          setStatus("denied");
        }
      } catch (err) {
        console.warn("Location detect failed", err);
        setStatus("error");
      }
    }
    detect();
    return () => { mounted = false; };
  }, []);

  const setManualLocation = (lat, lon, humanLabel = null) => {
    setCoords({ lat, lon });
    setDistrict(humanLabel ?? `Lat:${lat.toFixed(3)}, Lon:${lon.toFixed(3)}`);
    setStatus("granted");
  };

  const refresh = async () => {
    setStatus("pending");
    try {
      const p = await getCurrentPositionSafe();
      if (p && p.coords) {
        setCoords({ lat: p.coords.latitude, lon: p.coords.longitude });
        setDistrict(`Lat:${p.coords.latitude.toFixed(3)}, Lon:${p.coords.longitude.toFixed(3)}`);
        setStatus("granted");
      } else {
        setStatus("denied");
      }
    } catch (err) {
      setStatus("error");
    }
  };

  return (
    <LocationContext.Provider value={{ coords, district, status, setManualLocation, refresh }}>
      {children}
    </LocationContext.Provider>
  );
}
