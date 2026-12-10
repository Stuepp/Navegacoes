import type { Expedition } from '@/types/api';

export type CoordinatePair = [number, number];

/**
 * Validates that every coordinate is a finite [longitude, latitude] pair within WGS84 bounds.
 */
export function validateCoordinates(rawCoords: unknown): CoordinatePair[] {
  if (!Array.isArray(rawCoords) || rawCoords.length === 0) {
    throw new Error('Route must contain at least one coordinate pair.');
  }

  return rawCoords.map((point, index) => {
    if (!Array.isArray(point) || point.length < 2) {
      throw new Error(`Malformed coordinate at index ${index}.`);
    }
    const lng = Number(point[0]);
    const lat = Number(point[1]);

    if (!Number.isFinite(lng) || !Number.isFinite(lat)) {
      throw new Error(`Non-numeric coordinate at index ${index}.`);
    }
    if (lng < -180 || lng > 180) {
      throw new Error(`Longitude out of bounds [-180, 180] at index ${index}: ${lng}`);
    }
    if (lat < -90 || lat > 90) {
      throw new Error(`Latitude out of bounds [-90, 90] at index ${index}: ${lat}`);
    }

    return [lng, lat];
  });
}

export function parseGeoJsonRoute(raw: string): CoordinatePair[] {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    throw new Error('Invalid JSON/GeoJSON syntax.');
  }

  let coords: unknown = null;
  if (Array.isArray(json)) {
    coords = json;
  } else if (json && typeof json === 'object') {
    const obj = json as Record<string, unknown>;
    if (obj.type === 'FeatureCollection' && Array.isArray(obj.features)) {
      const lineFeature = obj.features.find(
        (f) =>
          f &&
          typeof f === 'object' &&
          (f as Record<string, unknown>).geometry &&
          ((f as Record<string, unknown>).geometry as Record<string, unknown>).type ===
            'LineString'
      ) as Record<string, unknown> | undefined;
      const firstFeature = lineFeature ?? (obj.features[0] as Record<string, unknown> | undefined);
      const geom = firstFeature?.geometry as Record<string, unknown> | undefined;
      coords = geom?.coordinates;
    } else if (obj.type === 'Feature' && obj.geometry && typeof obj.geometry === 'object') {
      coords = (obj.geometry as Record<string, unknown>).coordinates;
    } else if (obj.type === 'LineString') {
      coords = obj.coordinates;
    }
  }

  return validateCoordinates(coords);
}

/**
 * Parses KML <coordinates> blocks (lon,lat[,alt]) into WGS84 [lng, lat] pairs.
 */
export function parseKmlRoute(raw: string): CoordinatePair[] {
  const lineMatch = raw.match(/<LineString[^>]*>[\s\S]*?<coordinates[^>]*>([\s\S]*?)<\/coordinates>/i);
  const genericMatch = raw.match(/<coordinates[^>]*>([\s\S]*?)<\/coordinates>/i);
  const block = (lineMatch?.[1] ?? genericMatch?.[1] ?? '').trim();

  if (!block) {
    throw new Error('No <coordinates> found in KML file.');
  }

  const tuples = block.split(/\s+/).filter(Boolean);
  const parsed = tuples.map((tuple, idx) => {
    const parts = tuple.split(',');
    if (parts.length < 2) {
      throw new Error(`Invalid KML coordinate tuple at index ${idx}: "${tuple}"`);
    }
    return [Number(parts[0]), Number(parts[1])];
  });

  return validateCoordinates(parsed);
}

/**
 * Parses GPX <trkpt lat="..." lon="..."> or <rtept ...> into WGS84 [lng, lat] pairs.
 */
export function parseGpxRoute(raw: string): CoordinatePair[] {
  const pointRegex = /<(?:trkpt|rtept)\b([^>]*)>/gi;
  const coords: number[][] = [];
  let match: RegExpExecArray | null;

  while ((match = pointRegex.exec(raw)) !== null) {
    const attrs = match[1];
    const latMatch = attrs.match(/\blat\s*=\s*["']([^"']+)["']/i);
    const lonMatch = attrs.match(/\blon\s*=\s*["']([^"']+)["']/i);
    if (!latMatch || !lonMatch) {
      throw new Error('GPX track point is missing lat or lon attribute.');
    }
    coords.push([Number(lonMatch[1]), Number(latMatch[1])]);
  }

  if (coords.length === 0) {
    throw new Error('No <trkpt> or <rtept> points found in GPX file.');
  }

  return validateCoordinates(coords);
}

export function parseRouteFile(content: string, filename = ''): CoordinatePair[] {
  const lower = filename.toLowerCase();
  const trimmed = content.trim();

  if (lower.endsWith('.kml') || /<kml[\s>]/i.test(trimmed)) {
    return parseKmlRoute(content);
  }
  if (lower.endsWith('.gpx') || /<gpx[\s>]/i.test(trimmed)) {
    return parseGpxRoute(content);
  }
  return parseGeoJsonRoute(content);
}

export function serializeRouteToGeoJson(coords: number[][], name = 'Expedition Route'): string {
  const valid = validateCoordinates(coords);
  return JSON.stringify(
    {
      type: 'Feature',
      properties: { name },
      geometry: {
        type: 'LineString',
        coordinates: valid,
      },
    },
    null,
    2
  );
}

export interface ExpeditionBundle {
  version: number;
  exportedAt: string;
  expeditions: Expedition[];
}

export function serializeExpeditionBundle(expeditions: Expedition[]): string {
  const bundle: ExpeditionBundle = {
    version: 1,
    exportedAt: new Date().toISOString(),
    expeditions,
  };
  return JSON.stringify(bundle, null, 2);
}

export function parseExpeditionBundle(raw: string): Expedition[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Invalid JSON bundle file.');
  }

  const list = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as ExpeditionBundle).expeditions)
    ? (parsed as ExpeditionBundle).expeditions
    : null;

  if (!list || list.length === 0) {
    throw new Error('Bundle contains no expeditions.');
  }

  for (const exp of list) {
    if (!exp || typeof exp !== 'object' || typeof exp.name !== 'string') {
      throw new Error('Invalid expedition entry in bundle.');
    }
    if (Array.isArray(exp.route_geometry) && exp.route_geometry.length > 0) {
      validateCoordinates(exp.route_geometry);
    }
  }

  return list as Expedition[];
}
