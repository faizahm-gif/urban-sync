import { HYDERABAD_STATIONS, type StationConfig } from "./stations.js";
import type { StationReading } from "./waqi-client.js";

/** Readings are refreshed from WAQI at most this often; requests in between get the cached copy. */
export const CACHE_TTL_MS = 12 * 60_000;
/** A manual refresh skips the cache only if the cache is at least this old, so WAQI isn't hammered. */
export const MIN_MANUAL_REFRESH_MS = 60_000;

export type StationResult =
  | (StationReading & { status: "ok"; fetchedAt: string; stale: boolean })
  | { status: "unavailable"; stationId: string; name: string; reason: string };

export type AqiResponse = {
  stations: StationResult[];
  /** When WAQI was last asked for fresh readings. */
  refreshedAt: string;
  dataSource: "reported";
  scale: "usEpaAqi";
  attribution: string;
};

type FetchStation = (stationId: string) => Promise<StationReading>;

/**
 * Caches WAQI readings for all Hyderabad stations. Stations are fetched in parallel and fail
 * independently. A station that fails keeps its last good reading, marked stale.
 */
export function createAqiService(fetchStation: FetchStation, options: { now?: () => number; stations?: StationConfig[] } = {}) {
  const now = options.now ?? Date.now;
  const stations = options.stations ?? HYDERABAD_STATIONS;
  const lastGood = new Map<string, StationReading & { fetchedAt: string }>();
  let cached: { response: AqiResponse; at: number } | null = null;
  let inFlight: Promise<AqiResponse> | null = null;

  async function refresh(): Promise<AqiResponse> {
    const settled = await Promise.allSettled(stations.map((station) => fetchStation(station.waqiId)));
    const fetchedAt = new Date(now()).toISOString();

    const results: StationResult[] = settled.map((outcome, index) => {
      const station = stations[index];
      if (outcome.status === "fulfilled") {
        const reading = { ...outcome.value, fetchedAt };
        lastGood.set(station.waqiId, reading);
        return { ...reading, status: "ok", stale: false };
      }
      const previous = lastGood.get(station.waqiId);
      if (previous) return { ...previous, status: "ok", stale: true };
      const reason = outcome.reason instanceof Error ? outcome.reason.message : "Unknown error.";
      return { status: "unavailable", stationId: station.waqiId, name: station.name, reason };
    });

    const response: AqiResponse = {
      stations: results,
      refreshedAt: fetchedAt,
      dataSource: "reported",
      scale: "usEpaAqi",
      attribution: "World Air Quality Index Project (waqi.info) and the originating monitoring agencies",
    };
    cached = { response, at: now() };
    return response;
  }

  return {
    /** Latest readings: cached when fresh, otherwise fetched once even if many requests arrive together. */
    async getReadings({ forceRefresh = false } = {}): Promise<AqiResponse> {
      const age = cached ? now() - cached.at : Infinity;
      const isFresh = age < (forceRefresh ? MIN_MANUAL_REFRESH_MS : CACHE_TTL_MS);
      if (cached && isFresh) return cached.response;
      inFlight ??= refresh().finally(() => {
        inFlight = null;
      });
      return inFlight;
    },
  };
}

export type AqiService = ReturnType<typeof createAqiService>;
