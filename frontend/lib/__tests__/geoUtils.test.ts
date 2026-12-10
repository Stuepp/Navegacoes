import { describe, expect, it } from "vitest";
import {
  calculateBearingDegrees,
  calculateDurationDays,
  calculateRouteDistanceKm,
  getDynamicYearBounds,
  getRouteBounds,
  interpolateRoutePoint,
  kmToNauticalMiles,
} from "../geoUtils";
import type { Expedition } from "@/types/api";

describe("geoUtils", () => {
  it("calculates Haversine route distance along Lisbon -> Cape -> Calicut", () => {
    const coords = [
      [-9.1393, 38.7223], // Lisbon
      [18.4241, -33.9249], // Cape of Good Hope
      [75.7804, 11.2588], // Calicut
    ];
    const km = calculateRouteDistanceKm(coords);
    // Lisbon -> Cape (~8600 km) + Cape -> Calicut (~7600 km) ~ 16,200 km
    expect(km).toBeGreaterThan(15000);
    expect(km).toBeLessThan(17500);
    expect(kmToNauticalMiles(1852)).toBe(1000);
  });

  it("returns 0 distance for empty or single-point routes", () => {
    expect(calculateRouteDistanceKm([])).toBe(0);
    expect(calculateRouteDistanceKm([[-9.14, 38.72]])).toBe(0);
    expect(calculateRouteDistanceKm(undefined)).toBe(0);
  });

  it("calculates duration in days and rejects invalid/reversed dates", () => {
    expect(calculateDurationDays("1497-07-08", "1498-05-20")).toBe(316);
    expect(calculateDurationDays("1500-01-10", "1500-01-01")).toBeNull();
    expect(calculateDurationDays(undefined, "1500-01-01")).toBeNull();
  });

  it("computes dynamic year bounds with fallback", () => {
    expect(getDynamicYearBounds([])).toEqual({ min: 1490, max: 1550 });

    const sample: Expedition[] = [
      {
        id: 1,
        name: "Test Voyage",
        description: "Desc",
        start_stop_id: 1,
        end_stop_id: 2,
        start: {
          id: 1,
          data: "1492-08-03",
          description: "",
          location: "Palos",
          latitude: 37.2,
          longitude: -6.8,
        },
        end: {
          id: 2,
          data: "1522-09-06",
          description: "",
          location: "Sanlúcar",
          latitude: 36.7,
          longitude: -6.3,
        },
      },
    ];
    expect(getDynamicYearBounds(sample)).toEqual({ min: 1492, max: 1522 });
  });

  it("computes WGS84 bounding box for MapLibre fitBounds", () => {
    const bounds = getRouteBounds([
      [-9.14, 38.72],
      [75.78, -33.92],
    ]);
    expect(bounds).toEqual([
      [-9.14, -33.92],
      [75.78, 38.72],
    ]);
    expect(getRouteBounds([])).toBeNull();
  });

  it("interpolates route coordinates smoothly including antimeridian crossings", () => {
    const coords = [
      [0, 0],
      [10, 10],
    ];
    expect(interpolateRoutePoint(coords, 0)?.coord).toEqual([0, 0]);
    expect(interpolateRoutePoint(coords, 1)?.coord).toEqual([10, 10]);
    const mid = interpolateRoutePoint(coords, 0.5);
    expect(mid?.coord[0]).toBeCloseTo(5, 0);
    expect(mid?.coord[1]).toBeCloseTo(5, 0);

    // Antimeridian crossing: 170 to -170 should pass through +/-180, not 0
    const pacific = interpolateRoutePoint(
      [
        [170, 0],
        [-170, 0],
      ],
      0.5
    );
    expect(Math.abs(pacific?.coord[0] ?? 0)).toBeCloseTo(180, 1);
    expect(interpolateRoutePoint([], 0.5)).toBeNull();
  });

  it("calculates cardinal and antimeridian bearings accurately", () => {
    expect(calculateBearingDegrees([0, 0], [0, 10])).toBeCloseTo(0, 1);
    expect(calculateBearingDegrees([0, 0], [10, 0])).toBeCloseTo(90, 1);
    expect(calculateBearingDegrees([0, 10], [0, 0])).toBeCloseTo(180, 1);
    expect(calculateBearingDegrees([10, 0], [0, 0])).toBeCloseTo(270, 1);
    // Antimeridian eastward crossing: 170 -> -170 is due East (~90 deg)
    expect(calculateBearingDegrees([170, 0], [-170, 0])).toBeCloseTo(90, 1);
    expect(calculateBearingDegrees([0, 0], [0, 0])).toBe(0);
  });
});
