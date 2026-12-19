import maplibregl, { type GeoJSONSource, type ImageSource, type Map as MapLibreMap } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Feature, FeatureCollection } from "geojson";
import { useEffect, useEffectEvent, useRef } from "react";
import type { WasteReport } from "../incident/waste-report";
import { aqiBand, type StationReading } from "./air-quality";
import { heatmapBounds, heatmapPixels, HEATMAP_GRID, measuredStations } from "./aqi-heatmap";
import { osmLayers, type OsmLayer } from "./layers";
import type { Bounds, Place } from "./places";

/** Hyderabad city centre, longitude first. */
export const HYDERABAD_CENTER: [number, number] = [78.4867, 17.385];
export const DEFAULT_ZOOM = 12.5;

/** The map stays on Greater Hyderabad and its outskirts: west, south, east, north. */
export const HYDERABAD_MAX_BOUNDS: [number, number, number, number] = [77.95, 17.0, 79.05, 17.8];

export type MapViewState = { bounds: Bounds; zoom: number };

/** Where the map should move. A new `key` triggers the move, even to the same place. */
export type FlyTarget = { key: number; center: [number, number] };

/** A searched-for place. The map fits its bounds whenever a new one arrives. */
export type SearchedPlace = { key: number; name: string; location: [number, number]; bounds: Bounds };

type MapViewProps = {
  styleUrl: string;
  places: Place[];
  /** The searched-for place, drawn with its own marker. */
  searchedPlace: SearchedPlace | null;
  /** Air-quality stations to mark; their ids on the map are `station/<stationId>`. */
  stations: StationReading[];
  /** Community waste reports to mark; their ids on the map are `report/<reportId>`. */
  reports: WasteReport[];
  /** Stations to interpolate into the AQI heatmap, or null to hide it. */
  heatmapStations: StationReading[] | null;
  selectedId: string | null;
  flyTarget: FlyTarget | null;
  onSelect: (placeId: string) => void;
  onViewChange: (view: MapViewState) => void;
  onUnavailable: () => void;
};

const SOURCE_ID = "urban-sync-places";
const SEARCH_ICON = "searched-place";
const HEATMAP_ID = "urban-sync-aqi-heatmap";
const STATION_ICON_PREFIX = "aqi:";
const REPORT_ICON = "waste-report";

/** Map id of an air-quality station's marker. */
export const stationMarkerId = (stationId: string) => `station/${stationId}`;

/** Map id of a waste report's marker. */
export const reportMarkerId = (reportId: string) => `report/${reportId}`;

const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim();
}

/** Draws a round marker with a letter, at twice the size for sharp edges on high-density screens. */
function markerImage(letter: string, fill: string, ring: string, text: string): ImageData {
  const size = 56;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D is not available");
  context.beginPath();
  context.arc(size / 2, size / 2, size / 2 - 4, 0, Math.PI * 2);
  context.fillStyle = fill;
  context.fill();
  context.lineWidth = 4;
  context.strokeStyle = ring;
  context.stroke();
  context.fillStyle = text;
  context.font = "700 26px Inter, system-ui, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(letter, size / 2, size / 2 + 1);
  return context.getImageData(0, 0, size, size);
}

/** A diamond with "!", shaped unlike the round place markers and the AQI tags. */
function reportMarkerImage(): ImageData {
  const size = 56;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D is not available");
  const middle = size / 2;
  context.beginPath();
  context.moveTo(middle, 3);
  context.lineTo(size - 3, middle);
  context.lineTo(middle, size - 3);
  context.lineTo(3, middle);
  context.closePath();
  context.fillStyle = token("molten-700");
  context.fill();
  context.lineWidth = 4;
  context.strokeStyle = token("molten-300");
  context.stroke();
  context.fillStyle = token("ink");
  context.font = "800 26px Inter, system-ui, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText("!", middle, middle + 1);
  return context.getImageData(0, 0, size, size);
}

function layerMarker(layer: OsmLayer): ImageData {
  const tone = token(layer.tone);
  const dark = token("molten-950");
  return layer.outlined ? markerImage(layer.letter, dark, tone, tone) : markerImage(layer.letter, tone, dark, dark);
}

/** Station marker icon name: band and rounded AQI, drawn on demand by drawStationIcon. */
function stationIcon(station: StationReading): string {
  return `${STATION_ICON_PREFIX}${aqiBand(station.aqi)?.id ?? "none"}:${station.aqi === null ? "–" : Math.round(station.aqi)}`;
}

/** A rounded tag with the AQI number, in the band colour: shaped differently from the round place markers. */
function drawStationIcon(iconName: string): ImageData | null {
  const [, bandId, label] = iconName.split(":");
  const band = bandId === "none" ? null : aqiBand(Number(label));
  if (bandId !== "none" && !band) return null;
  const width = 76;
  const height = 48;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.beginPath();
  context.roundRect(3, 3, width - 6, height - 6, 12);
  context.fillStyle = band ? token(band.colorToken) : token("molten-900");
  context.fill();
  context.lineWidth = 4;
  context.strokeStyle = token("molten-950");
  context.stroke();
  context.fillStyle = band?.darkText ? token("molten-950") : token("ink");
  context.font = "800 24px Inter, system-ui, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(label, width / 2, height / 2 + 1);
  return context.getImageData(0, 0, width, height);
}

function toGeoJson(
  places: Place[],
  searchedPlace: MapViewProps["searchedPlace"],
  stations: StationReading[],
  reports: WasteReport[],
): FeatureCollection {
  const features: Feature[] = places.map((place) => ({
    type: "Feature",
    geometry: { type: "Point", coordinates: place.location },
    properties: { id: place.id, icon: place.layerId, name: place.name, priority: 0 },
  }));
  for (const station of stations) {
    features.push({
      type: "Feature",
      geometry: { type: "Point", coordinates: station.location.coordinates },
      properties: { id: stationMarkerId(station.stationId), icon: stationIcon(station), name: station.name, priority: 1 },
    });
  }
  // Reports saved without a location (voice reports, later) have nothing to pin.
  for (const report of reports) {
    if (!report.location) continue;
    features.push({
      type: "Feature",
      geometry: { type: "Point", coordinates: report.location.coordinates },
      properties: { id: reportMarkerId(report.reportId), icon: REPORT_ICON, name: report.reportId, priority: 1 },
    });
  }
  if (searchedPlace) {
    features.push({
      type: "Feature",
      geometry: { type: "Point", coordinates: searchedPlace.location },
      properties: { id: SEARCH_ICON, icon: SEARCH_ICON, name: searchedPlace.name, priority: 2 },
    });
  }
  return { type: "FeatureCollection", features };
}

/** Adds marker images, the places source and its layers. Runs again after every style change. */
function addPlaceLayers(map: MapLibreMap, data: FeatureCollection, selectedId: string | null) {
  const pixelRatio = 2;
  for (const layer of osmLayers) {
    if (!map.hasImage(layer.id)) map.addImage(layer.id, layerMarker(layer), { pixelRatio });
  }
  if (!map.hasImage(REPORT_ICON)) map.addImage(REPORT_ICON, reportMarkerImage(), { pixelRatio });
  if (!map.hasImage(SEARCH_ICON)) {
    map.addImage(SEARCH_ICON, markerImage("★", token("molten-300"), token("molten-950"), token("molten-950")), { pixelRatio });
  }

  map.addSource(SOURCE_ID, { type: "geojson", data });
  map.addLayer({
    id: `${SOURCE_ID}-halo`,
    type: "circle",
    source: SOURCE_ID,
    filter: ["==", ["get", "id"], selectedId ?? ""],
    paint: {
      "circle-radius": 22,
      "circle-color": token("molten-300"),
      "circle-opacity": 0.25,
      "circle-blur": 0.6,
      "circle-stroke-width": 2,
      "circle-stroke-color": token("molten-300"),
    },
  });
  map.addLayer({
    id: `${SOURCE_ID}-markers`,
    type: "symbol",
    source: SOURCE_ID,
    layout: {
      "icon-image": ["get", "icon"],
      "icon-allow-overlap": true,
      "icon-size": ["case", ["==", ["get", "icon"], SEARCH_ICON], 1.25, 1],
      "symbol-sort-key": ["get", "priority"],
    },
  });
}

type HeatmapImage = { url: string; coordinates: [[number, number], [number, number], [number, number], [number, number]] };

/** Renders the interpolated AQI grid to an image the map can stretch over its area. */
function renderHeatmap(stations: StationReading[] | null): HeatmapImage | null {
  if (!stations) return null;
  const measured = measuredStations(stations);
  const bounds = heatmapBounds(measured);
  if (!bounds) return null;
  const canvas = document.createElement("canvas");
  canvas.width = HEATMAP_GRID;
  canvas.height = HEATMAP_GRID;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.putImageData(new ImageData(heatmapPixels(measured, bounds), HEATMAP_GRID, HEATMAP_GRID), 0, 0);
  const [west, south, east, north] = bounds;
  return { url: canvas.toDataURL(), coordinates: [[west, north], [east, north], [east, south], [west, south]] };
}

/** Adds, updates or removes the heatmap layer in place, under the base map's labels and the markers. */
function applyHeatmap(map: MapLibreMap, heatmap: HeatmapImage | null) {
  const source = map.getSource<ImageSource>(HEATMAP_ID);
  if (!heatmap) {
    if (map.getLayer(HEATMAP_ID)) map.removeLayer(HEATMAP_ID);
    if (source) map.removeSource(HEATMAP_ID);
    return;
  }
  if (source) {
    source.updateImage(heatmap);
    return;
  }
  map.addSource(HEATMAP_ID, { type: "image", ...heatmap });
  const firstLabelLayer = map.getStyle().layers.find((layer) => layer.type === "symbol")?.id;
  map.addLayer(
    { id: HEATMAP_ID, type: "raster", source: HEATMAP_ID, paint: { "raster-resampling": "linear", "raster-fade-duration": 0 } },
    firstLabelLayer,
  );
}

function readView(map: MapLibreMap): MapViewState {
  const bounds = map.getBounds();
  return { bounds: [bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()], zoom: map.getZoom() };
}

/**
 * The MapLibre map: base map from `styleUrl`, a marker per place, and a halo on the selected one.
 * It holds no data of its own; the page passes everything in and hears about clicks and moves.
 */
export function MapView({
  styleUrl,
  places,
  searchedPlace,
  stations,
  reports,
  heatmapStations,
  selectedId,
  flyTarget,
  onSelect,
  onViewChange,
  onUnavailable,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const dataRef = useRef<FeatureCollection>(toGeoJson(places, searchedPlace, stations, reports));
  const heatmapRef = useRef<HeatmapImage | null>(null);
  const selectedRef = useRef(selectedId);

  const handleSelect = useEffectEvent(onSelect);
  const handleViewChange = useEffectEvent(onViewChange);
  const handleUnavailable = useEffectEvent(onUnavailable);

  // Create the map once.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let map: MapLibreMap;
    try {
      map = new maplibregl.Map({
        container,
        style: styleUrl,
        center: HYDERABAD_CENTER,
        zoom: DEFAULT_ZOOM,
        minZoom: 9,
        maxBounds: HYDERABAD_MAX_BOUNDS,
        maxPitch: 60,
        attributionControl: { compact: true },
      });
    } catch {
      handleUnavailable();
      return;
    }
    mapRef.current = map;

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "bottom-right");
    map.addControl(new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: true } }), "bottom-right");
    map.addControl(new maplibregl.ScaleControl({ unit: "metric" }), "bottom-left");

    map.on("style.load", () => {
      addPlaceLayers(map, dataRef.current, selectedRef.current);
      applyHeatmap(map, heatmapRef.current);
    });
    map.on("styleimagemissing", (event) => {
      if (!event.id.startsWith(STATION_ICON_PREFIX) || map.hasImage(event.id)) return;
      const image = drawStationIcon(event.id);
      if (image) map.addImage(event.id, image, { pixelRatio: 2 });
    });
    map.on("load", () => handleViewChange(readView(map)));
    map.on("moveend", () => handleViewChange(readView(map)));
    map.on("click", `${SOURCE_ID}-markers`, (event) => {
      const id = event.features?.[0]?.properties?.id;
      if (typeof id === "string" && id !== SEARCH_ICON) handleSelect(id);
    });
    map.on("mouseenter", `${SOURCE_ID}-markers`, () => (map.getCanvas().style.cursor = "pointer"));
    map.on("mouseleave", `${SOURCE_ID}-markers`, () => (map.getCanvas().style.cursor = ""));
    map.on("error", (event) => {
      if (!map.isStyleLoaded() && event.error?.message?.includes("style")) handleUnavailable();
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
    // The style changes through setStyle below, not by rebuilding the map.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch between dark and light base maps.
  useEffect(() => {
    mapRef.current?.setStyle(styleUrl);
  }, [styleUrl]);

  // Redraw markers when the places, stations or reports change. The source is updated in place, never duplicated.
  useEffect(() => {
    dataRef.current = toGeoJson(places, searchedPlace, stations, reports);
    const source = mapRef.current?.getSource<GeoJSONSource>(SOURCE_ID);
    source?.setData(dataRef.current);
  }, [places, searchedPlace, stations, reports]);

  // Redraw the heatmap when readings change or it's switched on or off.
  useEffect(() => {
    heatmapRef.current = renderHeatmap(heatmapStations);
    const map = mapRef.current;
    if (!map) return;
    // isStyleLoaded() stays false while tiles stream in, so try directly. If the style itself isn't
    // ready, MapLibre throws and the style.load handler adds the heatmap from heatmapRef instead.
    try {
      applyHeatmap(map, heatmapRef.current);
    } catch {
      // Added on style.load.
    }
  }, [heatmapStations]);

  // Move the halo to the selected marker.
  useEffect(() => {
    selectedRef.current = selectedId;
    const map = mapRef.current;
    if (map?.getLayer(`${SOURCE_ID}-halo`)) map.setFilter(`${SOURCE_ID}-halo`, ["==", ["get", "id"], selectedId ?? ""]);
  }, [selectedId]);

  // Fit the searched place.
  useEffect(() => {
    if (searchedPlace) mapRef.current?.fitBounds(searchedPlace.bounds, { padding: 80, maxZoom: 15, animate: !reducedMotion() });
  }, [searchedPlace]);

  // Centre a place chosen from the list.
  useEffect(() => {
    const map = mapRef.current;
    if (map && flyTarget) map.easeTo({ center: flyTarget.center, zoom: Math.max(map.getZoom(), 15), animate: !reducedMotion() });
  }, [flyTarget]);

  // MapLibre makes its container position: relative, so the full-size positioning lives on a wrapper.
  return (
    <div className="absolute inset-0">
      <div ref={containerRef} className="h-full w-full" role="region" aria-label="Interactive map of Hyderabad" />
    </div>
  );
}
