import { describe, expect, it } from "vitest";
import { aqiBand, distanceKm, estimateDustExposure, isCurrentReading, nearestStation, type StationResult } from "./air-quality";

const station = (stationId: string, coordinates: [number, number], values: { aqi?: number | null; pm10?: number | null }): StationResult => ({
  status: "ok",
  stationId,
  name: `Station ${stationId}`,
  location: { type: "Point", coordinates },
  aqi: values.aqi ?? null,
  pm25: null,
  pm10: values.pm10 ?? null,
  dominantPollutant: null,
  observedAt: null,
  fetchedAt: "2026-12-19T15:30:00Z",
  stale: false,
});

describe("aqiBand", () => {
  it("uses the US EPA band edges", () => {
    expect(aqiBand(50)?.id).toBe("good");
    expect(aqiBand(51)?.id).toBe("moderate");
    expect(aqiBand(150)?.id).toBe("sensitive");
    expect(aqiBand(151)?.id).toBe("unhealthy");
    expect(aqiBand(300)?.id).toBe("veryUnhealthy");
    expect(aqiBand(301)?.id).toBe("hazardous");
  });

  it("has no band without a reading, rather than treating it as zero", () => {
    expect(aqiBand(null)).toBeNull();
  });
});

describe("distanceKm", () => {
  it("measures Charminar to Hussain Sagar at about 6.9 km", () => {
    expect(distanceKm([78.4747, 17.3616], [78.4737, 17.4239])).toBeCloseTo(6.93, 1);
  });
});

describe("nearestStation", () => {
  const stations: StationResult[] = [
    station("near-no-aqi", [78.47, 17.36], { aqi: null }),
    station("far", [78.6, 17.5], { aqi: 90 }),
    { status: "unavailable", stationId: "down", name: "Down", reason: "WAQI could not be reached." },
  ];

  it("skips stations without the needed value and unavailable ones", () => {
    expect(nearestStation(stations, [78.47, 17.36])?.station.stationId).toBe("far");
  });

  it("returns null when no station has a reading", () => {
    expect(nearestStation([stations[0], stations[2]], [78.47, 17.36])).toBeNull();
  });
});

describe("estimateDustExposure", () => {
  it("divides the nearest PM10 sub-index by distance in km plus one", () => {
    const result = estimateDustExposure([station("a", [78.0, 17.0], { pm10: 120 })], [78.0, 17.0]);
    expect(result?.score).toBe(120);
    const farther = estimateDustExposure([station("a", [78.0, 17.0], { pm10: 120 })], [78.0, 17.09]);
    expect(farther?.distanceKm).toBeCloseTo(10, 0);
    expect(farther?.score).toBeCloseTo(120 / (farther!.distanceKm + 1), 6);
  });

  it("gives no estimate when no station reports PM10", () => {
    expect(estimateDustExposure([station("a", [78.0, 17.0], { aqi: 80 })], [78.0, 17.0])).toBeNull();
  });
});

describe("isCurrentReading", () => {
  const now = Date.parse("2026-12-19T15:00:00Z");
  const at = (observedAt: string | null) => ({ ...(station("a", [78, 17], { aqi: 90 }) as Extract<StationResult, { status: "ok" }>), observedAt });

  it("keeps readings from the last few hours and drops a station that stopped reporting long ago", () => {
    expect(isCurrentReading(at("2026-12-19T15:00:00+05:30"), now)).toBe(true); // 5.5 hours late, as these stations often are
    expect(isCurrentReading(at("2025-03-04T17:00:00+05:30"), now)).toBe(false);
    expect(isCurrentReading(at(null), now)).toBe(true);
  });
});
