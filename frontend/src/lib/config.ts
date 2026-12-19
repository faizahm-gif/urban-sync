/** Application configuration read from Vite environment variables (see .env.example). */
export const config = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? "/api",
  /** MapLibre style URLs for the dark and light base maps (OpenStreetMap data). */
  mapStyleDarkUrl: import.meta.env.VITE_MAP_STYLE_DARK_URL ?? "https://tiles.openfreemap.org/styles/dark",
  mapStyleLightUrl: import.meta.env.VITE_MAP_STYLE_LIGHT_URL ?? "https://tiles.openfreemap.org/styles/positron",
  /**
   * Overpass API endpoints for OpenStreetMap places (hospitals, schools, parks and so on), comma-separated.
   * The public servers are often busy, so each is tried in turn.
   */
  overpassUrls: (
    import.meta.env.VITE_OVERPASS_URLS ??
    "https://overpass-api.de/api/interpreter,https://maps.mail.ru/osm/tools/overpass/api/interpreter"
  )
    .split(",")
    .map((url: string) => url.trim())
    .filter(Boolean),
  /** Photon search endpoint for place-name suggestions while typing (OpenStreetMap data, built for autocomplete). */
  placeSuggestionsUrl: import.meta.env.VITE_PLACE_SUGGESTIONS_URL ?? "https://photon.komoot.io/api/",
  /** Nominatim search endpoint that turns a place name into coordinates. */
  geocoderUrl: import.meta.env.VITE_GEOCODER_URL ?? "https://nominatim.openstreetmap.org/search",
  /** Nominatim reverse endpoint that turns coordinates into a readable address. */
  reverseGeocoderUrl: import.meta.env.VITE_REVERSE_GEOCODER_URL ?? "https://nominatim.openstreetmap.org/reverse",
};
