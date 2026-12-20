import { describe, expect, it, vi } from "vitest";
import { CACHE_TTL_MS, createAqiService, MIN_MANUAL_REFRESH_MS } from "./aqi-service.js";
import type { StationReading } from "./waqi-client.js";

const stations = [
  { waqiId: "1", name: "Alpha" },
  { waqiId: "2", name: "Beta" },
];

const reading = (stationId: string, aqi: number): StationReading => ({
  stationId,
  name: `Station ${stationId}`,
  location: { type: "Point", coordinates: [78.4, 17.4] },
  aqi,
  pm25: aqi,
  pm10: 50,
  dominantPollutant: "pm25",
  observedAt: "2026-12-19T21:00:00+05:30",
});

function setup(fetchStation: (id: string) => Promise<StationReading>) {
  let clock = 1_000_000;
  const service = createAqiService(fetchStation, { now: () => clock, stations });
  return { service, advance: (ms: number) => (clock += ms) };
}

describe("aqi service", () => {
  it("keeps the other stations when one fails", async () => {
    const { service } = setup(async (id) => {
      if (id === "2") throw new Error("WAQI reported an error for this station: Unknown station.");
      return reading(id, 80);
    });
    const { stations: results } = await service.getReadings();
    expect(results[0]).toMatchObject({ status: "ok", stationId: "1", aqi: 80, stale: false });
    expect(results[1]).toEqual({ status: "unavailable", stationId: "2", name: "Beta", reason: expect.stringContaining("Unknown station") });
  });

  it("serves the cache until it expires", async () => {
    const fetchStation = vi.fn(async (id: string) => reading(id, 60));
    const { service, advance } = setup(fetchStation);
    await service.getReadings();
    advance(CACHE_TTL_MS - 1);
    await service.getReadings();
    expect(fetchStation).toHaveBeenCalledTimes(2); // one call per station, once
    advance(2);
    await service.getReadings();
    expect(fetchStation).toHaveBeenCalledTimes(4);
  });

  it("asks WAQI once for many requests arriving together", async () => {
    const fetchStation = vi.fn(async (id: string) => reading(id, 60));
    const { service } = setup(fetchStation);
    await Promise.all([service.getReadings(), service.getReadings(), service.getReadings()]);
    expect(fetchStation).toHaveBeenCalledTimes(2);
  });

  it("allows a manual refresh only once the cache is a minute old", async () => {
    const fetchStation = vi.fn(async (id: string) => reading(id, 60));
    const { service, advance } = setup(fetchStation);
    await service.getReadings();
    await service.getReadings({ forceRefresh: true });
    expect(fetchStation).toHaveBeenCalledTimes(2);
    advance(MIN_MANUAL_REFRESH_MS);
    await service.getReadings({ forceRefresh: true });
    expect(fetchStation).toHaveBeenCalledTimes(4);
  });

  it("keeps a station's last good reading, marked stale, when a refresh fails", async () => {
    let failing = false;
    const { service, advance } = setup(async (id) => {
      if (failing) throw new Error("WAQI could not be reached.");
      return reading(id, 90);
    });
    const first = await service.getReadings();
    failing = true;
    advance(CACHE_TTL_MS);
    const second = await service.getReadings();
    expect(second.stations[0]).toMatchObject({ status: "ok", aqi: 90, stale: true });
    expect(second.stations[0]).toHaveProperty("fetchedAt", (first.stations[0] as { fetchedAt: string }).fetchedAt);
  });
});
