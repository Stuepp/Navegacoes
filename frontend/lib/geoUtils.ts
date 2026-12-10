import type { Expedition } from "@/types/api";

const EARTH_RADIUS_KM = 6371;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Great-circle Haversine distance in kilometers between two WGS84 [lng, lat] points.
 */
export function calculateHaversineKm(
  a: [number, number],
  b: [number, number]
): number {
  const [lng1, lat1] = a;
  const [lng2, lat2] = b;

  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);

  const h =
    sinLat * sinLat +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * sinLng * sinLng;

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Total great-circle distance in kilometers along a WGS84 [lng, lat] coordinate sequence.
 */
export function calculateRouteDistanceKm(coords?: number[][]): number {
  if (!Array.isArray(coords) || coords.length < 2) {
    return 0;
  }

  let total = 0;
  for (let i = 1; i < coords.length; i++) {
    const prev = coords[i - 1];
    const curr = coords[i];
    if (
      !Array.isArray(prev) ||
      !Array.isArray(curr) ||
      prev.length < 2 ||
      curr.length < 2
    ) {
      continue;
    }
    const [lng1, lat1] = prev;
    const [lng2, lat2] = curr;
    if (
      !Number.isFinite(lng1) ||
      !Number.isFinite(lat1) ||
      !Number.isFinite(lng2) ||
      !Number.isFinite(lat2)
    ) {
      continue;
    }
    total += calculateHaversineKm([lng1, lat1], [lng2, lat2]);
  }

  return Math.round(total);
}

/**
 * Convert kilometers to nautical miles (rounded).
 */
export function kmToNauticalMiles(km: number): number {
  if (!Number.isFinite(km) || km <= 0) return 0;
  return Math.round(km / 1.852);
}

/**
 * Duration in whole days between two YYYY-MM-DD strings. Returns null if invalid or reversed.
 */
export function calculateDurationDays(
  startDate?: string,
  endDate?: string
): number | null {
  if (!startDate || !endDate) return null;
  const startMs = Date.parse(startDate);
  const endMs = Date.parse(endDate);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) {
    return null;
  }
  return Math.round((endMs - startMs) / (1000 * 60 * 60 * 24));
}

/**
 * Derive min/max year bounds from all expedition start/end/stop dates.
 */
export function getDynamicYearBounds(expeditions: Expedition[]): {
  min: number;
  max: number;
} {
  let min = Infinity;
  let max = -Infinity;

  for (const exp of expeditions) {
    const dates = [
      exp.start?.data,
      exp.end?.data,
      ...(exp.stops?.map((s) => s.data) ?? []),
    ];
    for (const dateStr of dates) {
      if (!dateStr || dateStr.length < 4) continue;
      const year = parseInt(dateStr.slice(0, 4), 10);
      if (Number.isFinite(year)) {
        if (year < min) min = year;
        if (year > max) max = year;
      }
    }
  }

  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    return { min: 1490, max: 1550 };
  }

  return { min, max };
}

/**
 * Compute WGS84 bounding box [[minLng, minLat], [maxLng, maxLat]] for MapLibre fitBounds.
 */
export function getRouteBounds(
  coords?: number[][]
): [[number, number], [number, number]] | null {
  if (!Array.isArray(coords) || coords.length === 0) return null;

  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;

  for (const pt of coords) {
    if (!Array.isArray(pt) || pt.length < 2) continue;
    const [lng, lat] = pt;
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) continue;
    if (lng < minLng) minLng = lng;
    if (lat < minLat) minLat = lat;
    if (lng > maxLng) maxLng = lng;
    if (lat > maxLat) maxLat = lat;
  }

  if (!Number.isFinite(minLng)) return null;
  return [
    [minLng, minLat],
    [maxLng, maxLat],
  ];
}

/**
 * Extract ordered [lng, lat] coordinates for an expedition, falling back to stops when route_geometry is absent.
 */
export function getExpeditionProgressCoords(expedition: Expedition | null): number[][] {
  if (!expedition) return [];
  if (Array.isArray(expedition.route_geometry) && expedition.route_geometry.length >= 2) {
    return expedition.route_geometry;
  }
  const stopPoints: number[][] = [];
  const candidates = [
    expedition.start,
    ...(expedition.stops ?? []),
    expedition.end,
  ];
  for (const stop of candidates) {
    if (
      stop &&
      Number.isFinite(stop.longitude) &&
      Number.isFinite(stop.latitude)
    ) {
      stopPoints.push([stop.longitude, stop.latitude]);
    }
  }
  return stopPoints;
}

/**
 * Interpolate [lng, lat] along a route coordinate array at normalized progress in [0, 1],
 * weighted by Haversine segment distance and handling antimeridian crossings cleanly.
 */
export function interpolateRoutePoint(
  coords: number[][],
  progress: number
): { coord: [number, number]; segmentIndex: number } | null {
  if (!Array.isArray(coords) || coords.length === 0) return null;

  const valid = coords.filter(
    (pt) =>
      Array.isArray(pt) &&
      pt.length >= 2 &&
      Number.isFinite(pt[0]) &&
      Number.isFinite(pt[1])
  );
  if (valid.length === 0) return null;
  if (valid.length === 1) {
    return { coord: [valid[0][0], valid[0][1]], segmentIndex: 0 };
  }

  const clamped = Math.max(0, Math.min(1, progress));
  if (clamped <= 0) {
    return { coord: [valid[0][0], valid[0][1]], segmentIndex: 0 };
  }
  if (clamped >= 1) {
    const last = valid[valid.length - 1];
    return { coord: [last[0], last[1]], segmentIndex: valid.length - 2 };
  }

  const segmentDistances: number[] = [];
  let totalDistance = 0;
  for (let i = 0; i < valid.length - 1; i++) {
    const d = calculateHaversineKm(
      [valid[i][0], valid[i][1]],
      [valid[i + 1][0], valid[i + 1][1]]
    );
    segmentDistances.push(d);
    totalDistance += d;
  }

  if (totalDistance <= 0) {
    return { coord: [valid[0][0], valid[0][1]], segmentIndex: 0 };
  }

  const targetDistance = clamped * totalDistance;
  let accumulated = 0;

  for (let i = 0; i < segmentDistances.length; i++) {
    const segLen = segmentDistances[i];
    if (accumulated + segLen >= targetDistance || i === segmentDistances.length - 1) {
      const localT = segLen > 0 ? (targetDistance - accumulated) / segLen : 0;
      const [lng1, lat1] = valid[i];
      const [lng2, lat2] = valid[i + 1];

      let dLng = lng2 - lng1;
      if (dLng > 180) dLng -= 360;
      else if (dLng < -180) dLng += 360;

      let lng = lng1 + dLng * localT;
      if (lng > 180) lng -= 360;
      if (lng < -180) lng += 360;

      const lat = lat1 + (lat2 - lat1) * localT;
      return { coord: [lng, lat], segmentIndex: i };
    }
    accumulated += segLen;
  }

  const last = valid[valid.length - 1];
  return { coord: [last[0], last[1]], segmentIndex: valid.length - 2 };
}

/**
 * Forward azimuth bearing in degrees [0, 360) from point a to point b (WGS84 [lng, lat]).
 * 0 = North, 90 = East, 180 = South, 270 = West.
 */
export function calculateBearingDegrees(
  a: [number, number],
  b: [number, number]
): number {
  const [lng1, lat1] = a;
  const [lng2, lat2] = b;
  if (
    !Number.isFinite(lng1) ||
    !Number.isFinite(lat1) ||
    !Number.isFinite(lng2) ||
    !Number.isFinite(lat2) ||
    (lng1 === lng2 && lat1 === lat2)
  ) {
    return 0;
  }

  const phi1 = toRadians(lat1);
  const phi2 = toRadians(lat2);
  let dLng = lng2 - lng1;
  if (dLng > 180) dLng -= 360;
  else if (dLng < -180) dLng += 360;
  const dLambda = toRadians(dLng);

  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);

  const deg = (Math.atan2(y, x) * 180) / Math.PI;
  return (deg + 360) % 360;
}
