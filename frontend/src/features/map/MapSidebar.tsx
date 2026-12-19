import type { ReactNode } from "react";
import { LayerBadge } from "./LayerBadge";
import { findOsmLayer, mapLayers, type OsmLayerId } from "./layers";
import type { Place } from "./places";

/** Cards listed before the rest are left to the map, so a long list stays quick to scroll. */
const MAX_CARDS = 100;

export type PlacesStatus =
  | { kind: "idle" }
  | { kind: "zoomIn" }
  | { kind: "loading" }
  | { kind: "error"; message: string; onRetry: () => void }
  | { kind: "ready"; places: Place[] };

type MapSidebarProps = {
  activeIds: OsmLayerId[];
  onToggleLayer: (id: OsmLayerId) => void;
  status: PlacesStatus;
  selectedId: string | null;
  onSelectPlace: (place: Place) => void;
  onClose: () => void;
  /** The live air-quality section, shown above the place layers. */
  airQuality: ReactNode;
  /** The community waste reports section, shown under air quality. */
  wasteReports: ReactNode;
};

/** Left panel: the layer switches, then the places those layers found in the current view. */
export function MapSidebar({ activeIds, onToggleLayer, status, selectedId, onSelectPlace, onClose, airQuality, wasteReports }: MapSidebarProps) {
  return (
    <aside
      aria-label="Map layers and places"
      className="absolute inset-y-0 left-0 z-20 flex w-[min(22rem,88vw)] flex-col border-r border-molten-400/25 bg-molten-950/95 backdrop-blur-md lg:static lg:bg-molten-950/85"
    >
      <div className="flex justify-end px-3 pt-3">
        <button
          type="button"
          onClick={onClose}
          className="rounded-full px-3 py-1.5 text-sm text-ink-muted hover:bg-molten-900 hover:text-molten-300"
        >
          Hide panel
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pb-6 [scrollbar-color:var(--color-molten-700)_transparent]">
      {airQuality}
      {wasteReports}

      <h2 className="mt-5 border-t border-molten-400/20 px-5 pt-4 font-display text-lg font-bold text-ink">Places</h2>
      <ul className="mt-2 flex flex-col gap-1 px-3">
        {mapLayers.map((layer) =>
          layer.kind === "osm" ? (
            <li key={layer.id}>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl px-2 py-2 hover:bg-molten-900/60">
                <input
                  type="checkbox"
                  checked={activeIds.includes(layer.id)}
                  onChange={() => onToggleLayer(layer.id)}
                  className="mt-1.5 size-4 accent-molten-400"
                />
                <LayerBadge layer={layer} />
                <span>
                  <span className="block text-sm font-medium text-ink">{layer.label}</span>
                  <span className="block text-xs text-ink-muted">{layer.description}</span>
                </span>
              </label>
            </li>
          ) : (
            <li key={layer.id} className="flex items-start gap-3 rounded-xl px-2 py-2 opacity-70">
              <input type="checkbox" disabled aria-describedby={`${layer.id}-reason`} aria-label={layer.label} className="mt-1.5 size-4" />
              <span aria-hidden="true" className="inline-flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-ink-muted/50 text-xs text-ink-muted">
                –
              </span>
              <span>
                <span className="block text-sm font-medium text-ink">{layer.label}</span>
                <span id={`${layer.id}-reason`} className="block text-xs text-ink-muted">
                  {layer.reason}
                </span>
              </span>
            </li>
          ),
        )}
      </ul>

      <div className="mt-4 border-t border-molten-400/20 px-3 pt-4">
        <h2 className="px-2 font-display text-lg font-bold text-ink">In this view</h2>
        <PlacesList status={status} selectedId={selectedId} onSelectPlace={onSelectPlace} />
      </div>
      </div>

      <p className="border-t border-molten-400/20 px-5 py-3 text-xs text-ink-muted">
        Places from OpenStreetMap contributors. Some may be missing or out of date.
      </p>
    </aside>
  );
}

function PlacesList({ status, selectedId, onSelectPlace }: Pick<MapSidebarProps, "status" | "selectedId" | "onSelectPlace">) {
  const message = (text: string) => <p className="mt-2 px-2 text-sm text-ink-muted">{text}</p>;

  switch (status.kind) {
    case "idle":
      return message("Switch on a layer, or ask for places in the search bar.");
    case "zoomIn":
      return message("Zoom in to see places. The map loads them for one area at a time.");
    case "loading":
      return (
        <div role="status" className="mt-3 flex flex-col gap-2 px-2">
          <span className="sr-only">Loading places</span>
          {[0, 1, 2].map((index) => (
            <span key={index} aria-hidden="true" className="h-14 animate-pulse rounded-xl bg-molten-900/70" />
          ))}
        </div>
      );
    case "error":
      return (
        <div role="alert" className="mt-2 px-2 text-sm">
          <p className="text-danger">{status.message}</p>
          <button type="button" onClick={status.onRetry} className="mt-2 font-semibold text-molten-300 underline hover:text-molten-400">
            Try again
          </button>
        </div>
      );
    case "ready": {
      if (status.places.length === 0) return message("Nothing on these layers here. Move the map or switch on another layer.");
      const shown = status.places.slice(0, MAX_CARDS);
      return (
        <>
          <p className="mt-1 px-2 text-xs text-ink-muted">
            {status.places.length} {status.places.length === 1 ? "place" : "places"}
            {status.places.length > MAX_CARDS && `, first ${MAX_CARDS} listed`}
          </p>
          <ul className="mt-2 flex flex-col gap-1.5">
            {shown.map((place) => (
              <li key={place.id}>
                <PlaceRow place={place} isSelected={place.id === selectedId} onSelect={() => onSelectPlace(place)} />
              </li>
            ))}
          </ul>
        </>
      );
    }
  }
}

function PlaceRow({ place, isSelected, onSelect }: { place: Place; isSelected: boolean; onSelect: () => void }) {
  const layer = findOsmLayer(place.layerId);
  const area = place.tags["addr:suburb"] ?? place.tags["addr:street"] ?? place.tags["addr:city"];

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={isSelected ? "true" : undefined}
      className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
        isSelected ? "border-molten-300/70 bg-molten-900" : "border-transparent hover:bg-molten-900/60"
      }`}
    >
      <LayerBadge layer={layer} />
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium text-ink">{place.name}</span>
        <span className="block truncate text-xs text-ink-muted">{area ? `${layer.singular}, ${area}` : layer.singular}</span>
      </span>
    </button>
  );
}
