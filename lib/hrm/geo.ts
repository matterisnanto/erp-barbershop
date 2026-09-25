/**
 * Geofencing helpers.
 *
 * The browser reading is only a *proposal*: `guard_attendance_geofence()` in
 * Postgres recomputes the distance from the branch's own coordinates and
 * overwrites `is_within_radius`, so a spoofed position cannot pass.
 */

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export interface GeoReading extends GeoPoint {
  accuracyMeters: number;
  capturedAt: string;
}

export interface GeofenceTarget extends GeoPoint {
  radiusMeters: number;
}

export interface GeofenceCheck {
  distanceMeters: number;
  radiusMeters: number;
  isWithinRadius: boolean;
  accuracyMeters: number;
  /**
   * Compass direction from the branch to the device (0–360°, 0 = north).
   * Only used to place the marker on the radar, but it makes the visual an
   * actual reading rather than a decoration.
   */
  bearingDegrees: number;
  /**
   * True when the GPS fix is coarser than the radius, i.e. the verdict is not
   * trustworthy even though the coordinates may sit inside the fence.
   */
  isAccuracySuspect: boolean;
  verdict: "INSIDE" | "OUTSIDE" | "UNCERTAIN";
}

/** Reasonable defaults for a phone in a mall: high accuracy, fail fast. */
export const GEO_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  timeout: 15000,
  maximumAge: 0,
};

/** Radius of the Earth in metres, matching the SQL implementation. */
const EARTH_RADIUS_METERS = 6371000;

export function isGeolocationSupported(): boolean {
  return typeof navigator !== "undefined" && "geolocation" in navigator;
}

export function haversineMeters(a: GeoPoint, b: GeoPoint): number {
  const deltaLat = toRadians(b.latitude - a.latitude);
  const deltaLon = toRadians(b.longitude - a.longitude);
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);

  const h =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;

  return Math.round(EARTH_RADIUS_METERS * 2 * Math.asin(Math.sqrt(h)));
}

function describePositionError(error: GeolocationPositionError): string {
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return "Izin lokasi ditolak. Aktifkan GPS untuk browser ini lalu coba lagi.";
    case error.POSITION_UNAVAILABLE:
      return "Lokasi tidak tersedia. Pastikan GPS/mode lokasi perangkat menyala.";
    case error.TIMEOUT:
      return "Waktu pengambilan lokasi habis. Coba lagi di area terbuka.";
    default:
      return error.message || "Gagal mendapatkan lokasi perangkat.";
  }
}

/** Promise wrapper around the callback-based Geolocation API. */
export function getCurrentReading(
  options: PositionOptions = GEO_OPTIONS,
): Promise<GeoReading> {
  return new Promise((resolve, reject) => {
    if (!isGeolocationSupported()) {
      reject(new Error("Browser ini tidak mendukung Geolocation API."));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracyMeters: Math.round(position.coords.accuracy),
          capturedAt: new Date(position.timestamp).toISOString(),
        });
      },
      (error) => reject(new Error(describePositionError(error))),
      options,
    );
  });
}

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

function toDegrees(radians: number): number {
  return (radians * 180) / Math.PI;
}

/** Initial great-circle bearing from `from` to `to`, normalised to 0–360°. */
export function bearingDegrees(from: GeoPoint, to: GeoPoint): number {
  const deltaLon = toRadians(to.longitude - from.longitude);
  const lat1 = toRadians(from.latitude);
  const lat2 = toRadians(to.latitude);

  const y = Math.sin(deltaLon) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(deltaLon);

  return Math.round((toDegrees(Math.atan2(y, x)) + 360) % 360);
}

export function checkGeofence(
  reading: GeoReading,
  target: GeofenceTarget,
): GeofenceCheck {
  const distanceMeters = haversineMeters(reading, target);
  const isWithinRadius = distanceMeters <= target.radiusMeters;
  const isAccuracySuspect = reading.accuracyMeters > target.radiusMeters;

  return {
    distanceMeters,
    radiusMeters: target.radiusMeters,
    isWithinRadius,
    accuracyMeters: reading.accuracyMeters,
    bearingDegrees: bearingDegrees(target, reading),
    isAccuracySuspect,
    verdict: !isWithinRadius
      ? "OUTSIDE"
      : isAccuracySuspect
        ? "UNCERTAIN"
        : "INSIDE",
  };
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;

  return `${(meters / 1000).toFixed(2)} km`;
}
