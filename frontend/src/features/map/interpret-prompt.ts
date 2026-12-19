import { mapLayers, type OsmLayerId, type UnavailableLayerId } from "./layers";

/** What a typed request asks the map to do. */
export type PromptIntent = {
  /** Layers to switch on, in the order the layers are listed. */
  layerIds: OsmLayerId[];
  /** Layers the request mentions that the map can't show yet. */
  unavailableIds: UnavailableLayerId[];
  /** A place to move the map to, or null to stay where it is. */
  place: string | null;
};

const PLACE_PHRASE = /^.*\b(?:near|around|in|at|close to|inside)\s+([^?.!]+?)\s*[?.!]*$/i;

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function mentions(text: string, keyword: string): boolean {
  return new RegExp(`\\b${escapeRegExp(keyword)}\\b`, "i").test(text);
}

/**
 * Reads a plain-language request such as "Show hospitals, schools and parks near Hyderabad".
 * Matching is by keyword: layer words switch layers on, and "near / in / around <place>" moves the map.
 * A request with no layer words is treated as a place search ("Charminar").
 */
export function interpretPrompt(prompt: string): PromptIntent {
  const text = prompt.trim();
  const layerIds: OsmLayerId[] = [];
  const unavailableIds: UnavailableLayerId[] = [];

  for (const layer of mapLayers) {
    if (!layer.keywords.some((keyword) => mentions(text, keyword))) continue;
    if (layer.kind === "osm") layerIds.push(layer.id);
    else unavailableIds.push(layer.id);
  }

  const placeMatch = text.match(PLACE_PHRASE);
  const place = placeMatch?.[1].trim().replace(/^the\s+/i, "") || null;
  const mentionsLayers = layerIds.length > 0 || unavailableIds.length > 0;

  return { layerIds, unavailableIds, place: place ?? (mentionsLayers || !text ? null : text) };
}
