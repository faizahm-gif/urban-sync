import { z } from "zod";

/** One station's latest reading, in the platform's own field names. */
export type StationReading = {
  stationId: string;
  name: string;
  /** GeoJSON Point, longitude first. */
  location: { type: "Point"; coordinates: [longitude: number, latitude: number] };
  /** AQI on the US EPA scale as WAQI reports it; null when the station sends none. */
  aqi: number | null;
  /** PM2.5 and PM10 as US EPA AQI sub-indices (WAQI's iaqi values), not µg/m³. */
  pm25: number | null;
  pm10: number | null;
  dominantPollutant: string | null;
  /** When the station measured it (ISO 8601). */
  observedAt: string | null;
};

const numberOrDash = z.union([z.number(), z.string()]).transform((value) => {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null; // WAQI sends "-" when a station has no value.
});
const subIndex = z.object({ v: numberOrDash }).optional();

/** The parts of WAQI's /feed/@id response the platform uses. Anything else is ignored. */
const waqiFeedSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("ok"),
    data: z.object({
      aqi: numberOrDash,
      dominentpol: z.string().optional(),
      city: z.object({
        name: z.string(),
        geo: z.tuple([z.number(), z.number()]), // WAQI sends [latitude, longitude].
      }),
      iaqi: z.object({ pm25: subIndex, pm10: subIndex }).partial().default({}),
      time: z.object({ iso: z.string().optional() }).optional(),
    }),
  }),
  z.object({ status: z.literal("error"), data: z.unknown() }),
]);

export class WaqiError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "WaqiError";
  }
}

/** Turns a WAQI feed response into a reading. Throws WaqiError for errors and malformed bodies. */
export function parseWaqiFeed(stationId: string, body: unknown): StationReading {
  const parsed = waqiFeedSchema.safeParse(body);
  if (!parsed.success) throw new WaqiError("WAQI sent a response in an unexpected format.");
  if (parsed.data.status === "error") {
    const reason = typeof parsed.data.data === "string" ? parsed.data.data : "unknown error";
    throw new WaqiError(`WAQI reported an error for this station: ${reason}.`);
  }

  const { data } = parsed.data;
  const [latitude, longitude] = data.city.geo;
  return {
    stationId,
    name: data.city.name,
    location: { type: "Point", coordinates: [longitude, latitude] },
    aqi: data.aqi,
    pm25: data.iaqi.pm25?.v ?? null,
    pm10: data.iaqi.pm10?.v ?? null,
    dominantPollutant: data.dominentpol || null,
    observedAt: data.time?.iso ?? null,
  };
}

const WAQI_BASE_URL = "https://api.waqi.info";
const REQUEST_TIMEOUT_MS = 10_000;

/** Fetches one station's latest reading. The token is sent to WAQI only and never appears in errors. */
export async function fetchWaqiStation(stationId: string, token: string, fetchImpl: typeof fetch = fetch): Promise<StationReading> {
  const url = `${WAQI_BASE_URL}/feed/@${encodeURIComponent(stationId)}/?token=${encodeURIComponent(token)}`;
  let response: Response;
  try {
    response = await fetchImpl(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  } catch (error) {
    throw new WaqiError("WAQI could not be reached.", { cause: error });
  }
  if (!response.ok) throw new WaqiError(`WAQI answered with HTTP ${response.status}.`);
  let body: unknown;
  try {
    body = await response.json();
  } catch (error) {
    throw new WaqiError("WAQI sent a response that isn't JSON.", { cause: error });
  }
  return parseWaqiFeed(stationId, body);
}
