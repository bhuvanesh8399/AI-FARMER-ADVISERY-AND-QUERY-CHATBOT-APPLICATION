/**
 * useLocation.js
 * - getCurrentPositionSafe: Promise wrapper for navigator.geolocation
 * - (simple utility only; the LocationContext uses it)
 */

export function getCurrentPositionSafe(options = { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }) {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      return reject(new Error("Geolocation not supported"));
    }
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error("Geolocation timeout"));
      }
    }, options.timeout + 100); // buffer

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(pos);
      },
      (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(err);
      },
      options
    );
  });
}
