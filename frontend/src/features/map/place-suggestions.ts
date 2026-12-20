import { config } from "../../lib/config";
import type { Bounds, GeocodedPlace } from "./places";

/** A place name offered while the visitor types, with everything needed to show it on the map. */
export type PlaceSuggestion = GeocodedPlace & {
  id: string;
  /** Short name shown in bold, e.g. "Ameerpet". */
  title: string;
  /** Where it is, e.g. "Hyderabad, Telangana". */
  context: string;
};

// Hyderabad and its outskirts: suggestions are limited to this box (west, south, east, north).
const HYDERABAD_BBOX = "78.15,17.15,78.80,17.70";
const SUGGESTION_RADIUS_DEGREES = 0.004; // About 400 m around a point that has no extent.

type PhotonFeature = {
  geometry?: { coordinates?: unknown };
  properties?: Record<string, unknown>;
};

const text = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : null);

/** Turns a Photon response into suggestions, skipping anything without a name or a position. */
export function parsePhotonResponse(body: unknown): PlaceSuggestion[] {
  const features = (body as { features?: unknown })?.features;
  if (!Array.isArray(features)) return [];

  const suggestions: PlaceSuggestion[] = [];
  const seen = new Set<string>();
  for (const feature of features as PhotonFeature[]) {
    const coordinates = feature.geometry?.coordinates;
    const properties = feature.properties ?? {};
    const title = text(properties.name) ?? text(properties.street);
    if (!title || !Array.isArray(coordinates) || coordinates.length < 2) continue;
    const [longitude, latitude] = coordinates.map(Number);
    if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) continue;

    // City (or mandal) and state. OSM districts in Hyderabad are often ward numbers, which don't help readers.
    const context = [text(properties.city) ?? text(properties.county), properties.state]
      .map(text)
      .filter((part): part is string => Boolean(part) && part !== title)
      .filter((part, index, parts) => parts.indexOf(part) === index)
      .join(", ");
    const key = `${title}|${context}`;
    if (seen.has(key)) continue;
    seen.add(key);

    // Photon's extent is [west, north, east, south].
    const extent = Array.isArray(properties.extent) ? properties.extent.map(Number) : [];
    const bounds: Bounds =
      extent.length === 4 && extent.every(Number.isFinite)
        ? [extent[0], extent[3], extent[2], extent[1]]
        : [
            longitude - SUGGESTION_RADIUS_DEGREES,
            latitude - SUGGESTION_RADIUS_DEGREES,
            longitude + SUGGESTION_RADIUS_DEGREES,
            latitude + SUGGESTION_RADIUS_DEGREES,
          ];

    suggestions.push({
      id: `${text(properties.osm_type) ?? "x"}/${String(properties.osm_id ?? key)}`,
      title,
      context,
      name: context ? `${title}, ${context}` : title,
      location: [longitude, latitude],
      bounds,
    });
  }
  return suggestions;
}

/** Place names in and around Hyderabad that match what the visitor has typed so far (Photon, OpenStreetMap data). */
export async function fetchPlaceSuggestions(query: string, signal?: AbortSignal): Promise<PlaceSuggestion[]> {
  const params = new URLSearchParams({ q: query, limit: "6", lang: "en", bbox: HYDERABAD_BBOX, lat: "17.385", lon: "78.4867" });
  const response = await fetch(`${config.placeSuggestionsUrl}?${params}`, { signal });
  if (!response.ok) throw new Error(`Place suggestions are unavailable (error ${response.status}).`);
  return parsePhotonResponse(await response.json());
}
