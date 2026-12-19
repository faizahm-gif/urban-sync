import maplibregl, { type Map as MapLibreMap, type Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useEffectEvent, useRef } from "react";
import { config } from "../../lib/config";
import { DEFAULT_ZOOM, HYDERABAD_CENTER, HYDERABAD_MAX_BOUNDS } from "../map/MapView";

type LocationPickerMapProps = {
  /** The chosen point, longitude first, or null before one is chosen. */
  value: [number, number] | null;
  onPick: (coordinates: [number, number]) => void;
  onUnavailable: () => void;
};

/** A pin in the waste-report colours: a rotated square, the same shape as report markers on the map. */
function pinElement(): HTMLElement {
  const element = document.createElement("div");
  element.className = "size-6 rotate-45 rounded-sm border-[3px] border-molten-950 bg-molten-300 shadow-glow-strong";
  element.setAttribute("aria-hidden", "true");
  return element;
}

/** The Hyderabad base map: click to drop the report pin, drag it to adjust. Loaded on demand with MapLibre. */
export default function LocationPickerMap({ value, onPick, onUnavailable }: LocationPickerMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const handlePick = useEffectEvent(onPick);
  const handleUnavailable = useEffectEvent(onUnavailable);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let map: MapLibreMap;
    try {
      map = new maplibregl.Map({
        container,
        style: config.mapStyleDarkUrl,
        center: value ?? HYDERABAD_CENTER,
        zoom: value ? 16 : DEFAULT_ZOOM - 1,
        minZoom: 9,
        maxBounds: HYDERABAD_MAX_BOUNDS,
        attributionControl: { compact: true },
      });
    } catch {
      handleUnavailable();
      return;
    }
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
    map.on("click", (event) => handlePick([event.lngLat.lng, event.lngLat.lat]));
    map.getCanvas().style.cursor = "crosshair";

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // The map is built once; the pin follows `value` below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Place or move the pin to the chosen point.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!value) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }
    if (!markerRef.current) {
      const marker = new maplibregl.Marker({ element: pinElement(), draggable: true }).setLngLat(value).addTo(map);
      marker.on("dragend", () => {
        const { lng, lat } = marker.getLngLat();
        handlePick([lng, lat]);
      });
      markerRef.current = marker;
    } else {
      markerRef.current.setLngLat(value);
    }
  }, [value]);

  return (
    <div className="relative h-72 overflow-hidden rounded-2xl border border-molten-400/40">
      <div ref={containerRef} className="absolute inset-0" role="region" aria-label="Map for choosing the report location" />
    </div>
  );
}
