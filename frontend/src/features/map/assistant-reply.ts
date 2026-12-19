import type { PromptIntent } from "./interpret-prompt";
import { findOsmLayer, mapLayers } from "./layers";
import { PLACES_PER_LAYER, type Place } from "./places";

export type SearchState =
  | { status: "none" }
  | { status: "pending"; query: string }
  | { status: "found"; name: string }
  | { status: "notFound"; query: string }
  | { status: "error"; message: string };

export type ResultsState = { status: "loading" } | { status: "zoomIn" } | { status: "error" } | { status: "ready"; places: Place[] };

/** Air quality at the searched place: its nearest monitoring station's live reading. */
export type NearbyAirState =
  | { status: "none" }
  | { status: "loading" }
  | { status: "unavailable" }
  | { status: "found"; stationName: string; aqi: number; bandLabel: string; distanceKm: number };

const joinList = (items: string[]) =>
  items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

/** First part of a Nominatim name ("Ameerpet, Hyderabad, Telangana, India" → "Ameerpet"). */
const shortName = (name: string) => name.split(",")[0].trim();

/** The assistant's answer to a request: what it found, where, and what it couldn't do. */
export function describeReply(
  intent: PromptIntent,
  search: SearchState,
  results: ResultsState,
  air: NearbyAirState = { status: "none" },
): string {
  const sentences: string[] = [];

  if (search.status === "pending") return `Finding ${search.query}…`;
  if (search.status === "notFound") {
    sentences.push(`I couldn't find "${search.query}" on the map. Try a neighbourhood, landmark or street name.`);
  }
  if (search.status === "error") sentences.push(search.message);

  const where = search.status === "found" ? ` around ${shortName(search.name)}` : " in this view";
  if (intent.layerIds.length > 0) {
    if (results.status === "loading") sentences.push(`Loading places from OpenStreetMap${where}…`);
    if (results.status === "zoomIn") sentences.push("Zoom in and I'll load the places for that area.");
    if (results.status === "error") sentences.push("OpenStreetMap didn't answer. Try again from the panel.");
    if (results.status === "ready") {
      const counts = intent.layerIds.map((id) => {
        const count = results.places.filter((place) => place.layerId === id).length;
        const layer = findOsmLayer(id);
        const label = (count === 1 ? layer.singular : layer.label).toLowerCase();
        return `${count >= PLACES_PER_LAYER ? `${PLACES_PER_LAYER}+` : count} ${label}`;
      });
      sentences.push(`Found ${joinList(counts)}${where}.`);
    }
  } else if (search.status === "found") {
    sentences.push(`Here's ${shortName(search.name)}. Switch on a layer to see what's nearby.`);
  }

  if (search.status === "found") {
    if (air.status === "loading") sentences.push("Loading live air quality…");
    if (air.status === "unavailable") sentences.push("Live air quality isn't available right now.");
    if (air.status === "found") {
      sentences.push(
        `Nearest air-quality station: ${air.stationName}, ${air.distanceKm.toFixed(1)} km away, AQI ${Math.round(air.aqi)} (${air.bandLabel}).`,
      );
    }
  }

  for (const id of intent.unavailableIds) {
    const layer = mapLayers.find((candidate) => candidate.id === id);
    if (layer?.kind === "unavailable") sentences.push(`${layer.label}: ${layer.reason}`);
  }

  if (sentences.length === 0) {
    sentences.push('Name a kind of place and an area, like "schools near Ameerpet".');
  }
  return sentences.join(" ");
}
