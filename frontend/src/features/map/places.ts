import { config } from "../../lib/config";
import { findOsmLayer, layerMatches, type OsmLayerId } from "./layers";

/** West, south, east, north in degrees (WGS84). */
export type Bounds = [west: number, south: number, east: number, north: number];

/** A real place from OpenStreetMap, shown as a marker and a card. */
export type Place = {
  /** OpenStreetMap type and id, e.g. "node/123". */
  id: string;
  layerId: OsmLayerId;
  name: string;
  /** Longitude first, as GeoJSON expects. */
  location: [longitude: number, latitude: number];
  tags: Record<string, string>;
};

/** How long one Overpass server gets to answer before the next one is tried. */
const OVERPASS_SERVER_TIMEOUT_MS = 30_000;

/** Most places each layer asks Overpass for, so a dense area stays quick to load and draw. */
export const PLACES_PER_LAYER = 200;

/** Overpass QL that fetches every active layer's places inside the bounds, each layer capped separately. */
export function buildOverpassQuery(layerIds: OsmLayerId[], [west, south, east, north]: Bounds): string {
  const bbox = [south, west, north, east].map((value) => value.toFixed(5)).join(",");
  const statements = layerIds.map((layerId) => {
    const selectors = findOsmLayer(layerId)
      .filters.map((filter) => `nwr["${filter.key}"~"^(${filter.values.join("|")})$"](${bbox});`)
      .join("");
    return `(${selectors});out center tags ${PLACES_PER_LAYER};`;
  });
  return `[out:json][timeout:25];${statements.join("")}`;
}

type OverpassElement = {
  type?: unknown;
  id?: unknown;
  lat?: unknown;
  lon?: unknown;
  center?: { lat?: unknown; lon?: unknown };
  tags?: unknown;
};

const isNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);

/** Turns an Overpass response into places, dropping anything malformed or outside the requested layers. */
export function parseOverpassResponse(body: unknown, layerIds: OsmLayerId[]): Place[] {
  const elements = (body as { elements?: unknown })?.elements;
  if (!Array.isArray(elements)) throw new Error("OpenStreetMap returned an unexpected response.");

  const layers = layerIds.map(findOsmLayer);
  const places = new Map<string, Place>();

  for (const element of elements as OverpassElement[]) {
    const latitude = isNumber(element.lat) ? element.lat : element.center?.lat;
    const longitude = isNumber(element.lon) ? element.lon : element.center?.lon;
    if (!isNumber(latitude) || !isNumber(longitude) || typeof element.type !== "string" || !isNumber(element.id)) continue;
    if (!element.tags || typeof element.tags !== "object") continue;

    const tags = Object.fromEntries(
      Object.entries(element.tags).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
    );
    const layer = layers.find((candidate) => layerMatches(candidate, tags));
    if (!layer) continue;

    const id = `${element.type}/${element.id}`;
    places.set(id, {
      id,
      layerId: layer.id,
      name: tags.name ?? tags["name:en"] ?? `Unnamed ${layer.singular.toLowerCase()}`,
      location: [longitude, latitude],
      tags,
    });
  }

  return [...places.values()];
}

/**
 * Fetches the active layers' places inside the bounds from the Overpass API.
 * Public Overpass servers are often overloaded, so a busy or unreachable one hands over to the next.
 */
export async function fetchPlaces(
  layerIds: OsmLayerId[],
  bounds: Bounds,
  signal?: AbortSignal,
  endpoints: string[] = config.overpassUrls,
): Promise<Place[]> {
  const body = new URLSearchParams({ data: buildOverpassQuery(layerIds, bounds) }).toString();

  for (const endpoint of endpoints) {
    let response: Response;
    try {
      const timeout = AbortSignal.timeout(OVERPASS_SERVER_TIMEOUT_MS);
      response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      });
    } catch (error) {
      if (signal?.aborted) throw error;
      continue; // Unreachable or too slow: try the next server.
    }
    if (response.status === 429 || response.status >= 500) continue; // Busy: try the next server.
    if (!response.ok) throw new Error(`OpenStreetMap couldn't load places (error ${response.status}).`);
    try {
      return parseOverpassResponse(await response.json(), layerIds);
    } catch (error) {
      if (signal?.aborted) throw error;
      continue; // A busy server can answer 200 with an error page instead of JSON.
    }
  }

  throw new Error("Every OpenStreetMap server is busy right now. Wait a few seconds and try again.");
}

/** A searched-for place, from Nominatim. */
export type GeocodedPlace = { name: string; location: [number, number]; bounds: Bounds };

// Hyderabad and its outskirts: searches prefer results here but can still find places elsewhere in India.
const HYDERABAD_VIEWBOX = "78.20,17.65,78.75,17.15";

/** Looks up a place name with Nominatim. Returns null when nothing matches. */
export async function geocodePlace(query: string, signal?: AbortSignal): Promise<GeocodedPlace | null> {
  const params = new URLSearchParams({
    q: query,
    format: "jsonv2",
    limit: "1",
    countrycodes: "in",
    viewbox: HYDERABAD_VIEWBOX,
  });
  let response: Response;
  try {
    response = await fetch(`${config.geocoderUrl}?${params}`, { signal, headers: { "Accept-Language": "en" } });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error("Place search couldn't reach OpenStreetMap. Try again in a moment.", { cause: error });
  }
  if (!response.ok) throw new Error(`Place search couldn't find "${query}" right now (error ${response.status}). Try again in a moment.`);

  const results: unknown = await response.json();
  const first = Array.isArray(results) ? (results[0] as Record<string, unknown> | undefined) : undefined;
  if (!first) return null;

  const latitude = Number(first.lat);
  const longitude = Number(first.lon);
  const box = Array.isArray(first.boundingbox) ? first.boundingbox.map(Number) : [];
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;

  const [south, north, west, east] = box.length === 4 && box.every(Number.isFinite) ? box : [latitude, latitude, longitude, longitude];
  return {
    name: typeof first.display_name === "string" ? first.display_name : query,
    location: [longitude, latitude],
    bounds: [west, south, east, north],
  };
}

/** The readable address at a point, from Nominatim. Returns null when the point has no address. */
export async function reverseGeocode([longitude, latitude]: [number, number], signal?: AbortSignal): Promise<string | null> {
  const params = new URLSearchParams({ lat: String(latitude), lon: String(longitude), format: "jsonv2", zoom: "18" });
  let response: Response;
  try {
    response = await fetch(`${config.reverseGeocoderUrl}?${params}`, { signal, headers: { "Accept-Language": "en" } });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error("Couldn't reach OpenStreetMap to look up the address.", { cause: error });
  }
  if (!response.ok) throw new Error(`The address lookup failed (error ${response.status}).`);
  const result: unknown = await response.json();
  return result && typeof result === "object" && "display_name" in result && typeof result.display_name === "string"
    ? result.display_name
    : null;
}
