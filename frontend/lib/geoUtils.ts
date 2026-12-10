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
