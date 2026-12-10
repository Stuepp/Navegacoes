import { describe, expect, it } from 'vitest';
import {
  parseExpeditionBundle,
  parseGeoJsonRoute,
  parseGpxRoute,
  parseKmlRoute,
  parseRouteFile,
  serializeExpeditionBundle,
  serializeRouteToGeoJson,
  validateCoordinates,
} from '../routeFormats';

describe('routeFormats', () => {
  it('validates WGS84 [lng, lat] bounds', () => {
    expect(validateCoordinates([[-9.14, 38.72], [75.78, 11.25]])).toEqual([
      [-9.14, 38.72],
      [75.78, 11.25],
    ]);
    expect(() => validateCoordinates([[181, 0]])).toThrow(/Longitude out of bounds/);
    expect(() => validateCoordinates([[0, -95]])).toThrow(/Latitude out of bounds/);
    expect(() => validateCoordinates([])).toThrow(/at least one/);
  });

  it('parses GeoJSON FeatureCollection, Feature, and LineString', () => {
    const geojson = JSON.stringify({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates: [
              [-9.14, 38.72],
              [18.42, -33.92],
            ],
          },
        },
      ],
    });
    expect(parseGeoJsonRoute(geojson)).toEqual([
      [-9.14, 38.72],
      [18.42, -33.92],
    ]);
    expect(() => parseGeoJsonRoute('{bad')).toThrow(/Invalid JSON/);
  });

  it('parses KML LineString coordinates in [lng, lat] order', () => {
    const kml = `<?xml version="1.0" encoding="UTF-8"?>
      <kml xmlns="http://www.opengis.net/kml/2.2">
        <Placemark>
          <LineString>
            <coordinates>
              -9.14,38.72,0 -17.44,14.69,0 75.78,11.25,0
            </coordinates>
          </LineString>
        </Placemark>
      </kml>`;
    expect(parseRouteFile(kml, 'voyage.kml')).toEqual([
      [-9.14, 38.72],
      [-17.44, 14.69],
      [75.78, 11.25],
    ]);
    expect(() => parseKmlRoute('<kml></kml>')).toThrow(/No <coordinates>/);
  });

  it('parses GPX trackpoints and converts lat/lon to [lng, lat]', () => {
    const gpx = `<?xml version="1.0" encoding="UTF-8"?>
      <gpx version="1.1">
        <trk><trkseg>
          <trkpt lat="38.72" lon="-9.14"></trkpt>
          <trkpt lon="75.78" lat="11.25"></trkpt>
        </trkseg></trk>
      </gpx>`;
    expect(parseRouteFile(gpx, 'voyage.gpx')).toEqual([
      [-9.14, 38.72],
      [75.78, 11.25],
    ]);
    expect(() => parseGpxRoute('<gpx><trkpt lat="38.72"/></gpx>')).toThrow(/missing lat or lon/);
  });

  it('serializes route to GeoJSON and round-trips expedition bundle', () => {
    const serialized = serializeRouteToGeoJson([[-9.14, 38.72], [75.78, 11.25]], 'India');
    expect(parseGeoJsonRoute(serialized)).toEqual([
      [-9.14, 38.72],
      [75.78, 11.25],
    ]);

    const bundle = serializeExpeditionBundle([
      {
        id: 1,
        name: 'Test Voyage',
        description: 'Desc',
        start_stop_id: 1,
        end_stop_id: 2,
        route_geometry: [[-9.14, 38.72], [75.78, 11.25]],
      },
    ]);
    const restored = parseExpeditionBundle(bundle);
    expect(restored).toHaveLength(1);
    expect(restored[0].name).toBe('Test Voyage');
    expect(() => parseExpeditionBundle('{"expeditions":[]}')).toThrow(/no expeditions/);
  });
});
