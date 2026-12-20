import { apiRequest } from "../../lib/api-client";

/** A station reading from GET /api/aqi (backend/src/station/aqi-service.ts). */
export type StationReading = {
  status: "ok";
  stationId: string;
  name: string;
  /** GeoJSON Point, longitude first. */
  location: { type: "Point"; coordinates: [longitude: number, latitude: number] };
  /** US EPA AQI as WAQI reports it. */
  aqi: number | null;
  /** US EPA AQI sub-indices, not µg/m³. */
  pm25: number | null;
  pm10: number | null;
  dominantPollutant: string | null;
  observedAt: string | null;
  /** When the server last got this reading from WAQI. */
  fetchedAt: string;
  /** True when WAQI failed on the last refresh and this is the previous reading. */
  stale: boolean;
};

export type UnavailableStation = { status: "unavailable"; stationId: string; name: string; reason: string };

export type StationResult = StationReading | UnavailableStation;

export type AirQualityResponse = {
  stations: StationResult[];
  refreshedAt: string;
  dataSource: "reported";
  scale: "usEpaAqi";
  attribution: string;
};

/** Reads live AQI for Hyderabad's stations. The server caches WAQI for about 12 minutes. */
export function fetchAirQuality({ refresh = false } = {}): Promise<AirQualityResponse> {
  return apiRequest<AirQualityResponse>(refresh ? "/aqi?refresh=true" : "/aqi");
}

/**
 * A reading older than this is not current air quality (CPCB's own sub-indices use 24-hour averages). WAQI keeps serving a station's last value
 * after it stops reporting (the US Consulate station's last reading is from March 2025), so the map
 * shows those as outdated and leaves them out of the heatmap, nearest-station answers and estimates.
 */
export const MAX_READING_AGE_HOURS = 24; // Hyderabad stations often publish 3–6 hours late.

/** True when the station measured within MAX_READING_AGE_HOURS. A reading with no time counts as current. */
export function isCurrentReading(station: StationReading, now = Date.now()): boolean {
  if (!station.observedAt) return true;
  const observed = new Date(station.observedAt).getTime();
  return Number.isNaN(observed) || now - observed <= MAX_READING_AGE_HOURS * 3_600_000;
}

export type AqiBandId = "good" | "moderate" | "sensitive" | "unhealthy" | "veryUnhealthy" | "hazardous";

export type AqiBand = {
  id: AqiBandId;
  label: string;
  range: string;
  /** Design token for the band colour (src/design/theme.css). */
  colorToken: string;
  /** Whether text on the band colour should be dark (light colours) or light. */
  darkText: boolean;
};

/** US EPA AQI bands, lowest first. */
export const AQI_BANDS: (AqiBand & { max: number })[] = [
  { id: "good", label: "Good", range: "0–50", max: 50, colorToken: "aqi-good", darkText: true },
  { id: "moderate", label: "Moderate", range: "51–100", max: 100, colorToken: "aqi-moderate", darkText: true },
  { id: "sensitive", label: "Unhealthy for sensitive groups", range: "101–150", max: 150, colorToken: "aqi-sensitive", darkText: true },
  { id: "unhealthy", label: "Unhealthy", range: "151–200", max: 200, colorToken: "aqi-unhealthy", darkText: false },
  { id: "veryUnhealthy", label: "Very unhealthy", range: "201–300", max: 300, colorToken: "aqi-very-unhealthy", darkText: false },
  { id: "hazardous", label: "Hazardous", range: "301+", max: Infinity, colorToken: "aqi-hazardous", darkText: false },
];

/** The band an AQI value falls in, or null when the station sent no AQI. */
export function aqiBand(aqi: number | null): AqiBand | null {
  if (aqi === null) return null;
  return AQI_BANDS.find((band) => Math.round(aqi) <= band.max) ?? null;
}

/** Straight-line (great-circle) distance in kilometres between two [longitude, latitude] points. */
export function distanceKm([lng1, lat1]: [number, number], [lng2, lat2]: [number, number]): number {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** The nearest station that has the wanted value, with its distance. Null when no station qualifies. */
export function nearestStation(
  stations: StationResult[],
  location: [number, number],
  needs: "aqi" | "pm10" = "aqi",
): { station: StationReading; distanceKm: number } | null {
  let best: { station: StationReading; distanceKm: number } | null = null;
  for (const station of stations) {
    if (station.status !== "ok" || station[needs] === null) continue;
    const distance = distanceKm(location, station.location.coordinates);
    if (!best || distance < best.distanceKm) best = { station, distanceKm: distance };
  }
  return best;
}

/**
 * Estimated Construction Dust Exposure: an experimental proximity score, not a measurement.
 *
 *   exposure = PM10 / (d + 1)
 *
 * PM10 is the nearest station's PM10 sub-index on the US EPA AQI scale (WAQI's iaqi.pm10, a unitless
 * index, not µg/m³). d is the straight-line distance in kilometres from the site to that station.
 * Adding 1 keeps a site right next to a station from dividing by zero. The result is in index points.
 * It says how dusty the nearest measured air is, discounted by distance. It does not measure what
 * the site itself emits.
 */
export function estimateDustExposure(
  stations: StationResult[],
  siteLocation: [number, number],
): { score: number; station: StationReading; distanceKm: number; pm10: number } | null {
  const nearest = nearestStation(stations, siteLocation, "pm10");
  if (!nearest || nearest.station.pm10 === null) return null;
  return {
    score: nearest.station.pm10 / (nearest.distanceKm + 1),
    station: nearest.station,
    distanceKm: nearest.distanceKm,
    pm10: nearest.station.pm10,
  };
}

const POLLUTANT_NAMES: Record<string, string> = {
  pm25: "PM2.5",
  pm10: "PM10",
  o3: "Ozone",
  no2: "Nitrogen dioxide",
  so2: "Sulphur dioxide",
  co: "Carbon monoxide",
};

export const pollutantName = (code: string) => POLLUTANT_NAMES[code] ?? code.toUpperCase();

const timeFormat = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

/** A time in Hyderabad's time zone, e.g. "19 Dec 2026, 9:00 pm". */
export const formatTime = (iso: string) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : timeFormat.format(date);
};
