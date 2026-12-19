/** An OpenStreetMap tag match: the element's `key` tag must equal one of `values`. */
export type TagFilter = { key: string; values: string[] };

/** Map layers whose places come from OpenStreetMap. */
export type OsmLayerId = "hospitals" | "schools" | "parks" | "transit" | "construction" | "development";

/** Map layers that need a data source the app doesn't have yet. */
export type UnavailableLayerId = "traffic";

export type LayerId = OsmLayerId | UnavailableLayerId;

/** Colour tokens from src/design/theme.css that a marker can use. */
export type MarkerTone = "molten-300" | "molten-400" | "molten-500" | "molten-600" | "molten-700";

export type OsmLayer = {
  kind: "osm";
  id: OsmLayerId;
  label: string;
  /** What a single place is called, used when it has no name in OpenStreetMap. */
  singular: string;
  description: string;
  /** Letter drawn on the marker, so a layer never depends on colour alone. */
  letter: string;
  tone: MarkerTone;
  /** Outlined markers have a dark fill and a coloured ring; the rest are filled. */
  outlined: boolean;
  filters: TagFilter[];
  /** Words in a prompt that switch this layer on. */
  keywords: string[];
};

export type UnavailableLayer = {
  kind: "unavailable";
  id: UnavailableLayerId;
  label: string;
  reason: string;
  keywords: string[];
};

export type MapLayer = OsmLayer | UnavailableLayer;

export const mapLayers: MapLayer[] = [
  {
    kind: "osm",
    id: "hospitals",
    label: "Hospitals and clinics",
    singular: "Hospital or clinic",
    description: "Hospitals and clinics mapped in OpenStreetMap.",
    letter: "H",
    tone: "molten-300",
    outlined: false,
    filters: [{ key: "amenity", values: ["hospital", "clinic"] }],
    keywords: ["hospital", "hospitals", "clinic", "clinics", "health", "healthcare", "medical"],
  },
  {
    kind: "osm",
    id: "schools",
    label: "Schools and colleges",
    singular: "School or college",
    description: "Schools, colleges and universities.",
    letter: "S",
    tone: "molten-500",
    outlined: false,
    filters: [{ key: "amenity", values: ["school", "college", "university"] }],
    keywords: ["school", "schools", "college", "colleges", "university", "universities", "education"],
  },
  {
    kind: "osm",
    id: "parks",
    label: "Parks and green spaces",
    singular: "Park or garden",
    description: "Parks, gardens and nature reserves.",
    letter: "P",
    tone: "molten-300",
    outlined: true,
    filters: [{ key: "leisure", values: ["park", "garden", "nature_reserve"] }],
    keywords: ["park", "parks", "garden", "gardens", "green", "greenery", "lake"],
  },
  {
    kind: "osm",
    id: "transit",
    label: "Public transport",
    singular: "Station",
    description: "Metro and rail stations, and bus stations.",
    letter: "T",
    tone: "molten-600",
    outlined: false,
    filters: [
      { key: "railway", values: ["station", "halt"] },
      { key: "amenity", values: ["bus_station"] },
    ],
    keywords: ["metro", "bus", "buses", "train", "rail", "railway", "station", "stations", "transit", "transport"],
  },
  {
    kind: "osm",
    id: "construction",
    label: "Construction sites",
    singular: "Construction site",
    description: "Buildings, roads and land marked as under construction.",
    letter: "C",
    tone: "molten-700",
    outlined: false,
    filters: [
      { key: "landuse", values: ["construction"] },
      { key: "building", values: ["construction"] },
      { key: "highway", values: ["construction"] },
    ],
    keywords: ["construction", "infrastructure", "roadwork", "roadworks", "building site", "debris"],
  },
  {
    kind: "osm",
    id: "development",
    label: "Development land",
    singular: "Development land",
    description: "Land marked as brownfield or greenfield: cleared or set aside for new building.",
    letter: "D",
    tone: "molten-500",
    outlined: true,
    filters: [{ key: "landuse", values: ["brownfield", "greenfield"] }],
    keywords: ["development", "developments", "brownfield", "greenfield", "zone", "zones", "planning"],
  },
  {
    kind: "unavailable",
    id: "traffic",
    label: "Traffic congestion",
    reason: "Needs a live traffic feed, which isn't connected yet. The map doesn't show estimated traffic.",
    keywords: ["traffic", "congestion", "jam", "jams"],
  },
];

export const osmLayers = mapLayers.filter((layer): layer is OsmLayer => layer.kind === "osm");

export function findOsmLayer(id: OsmLayerId): OsmLayer {
  const layer = osmLayers.find((candidate) => candidate.id === id);
  if (!layer) throw new Error(`Unknown map layer: ${id}`);
  return layer;
}

/** True when an OpenStreetMap element's tags match any of the layer's filters. */
export function layerMatches(layer: OsmLayer, tags: Record<string, string>): boolean {
  return layer.filters.some((filter) => filter.values.includes(tags[filter.key]));
}
