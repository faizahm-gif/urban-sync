import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import LocationPickerMap from "./LocationPickerMap";

type Handler = (event: unknown) => void;
const maps: { handlers: Record<string, Handler> }[] = [];
const markers: { lngLat: [number, number]; handlers: Record<string, Handler> }[] = [];

// A stand-in MapLibre that records clicks and markers, since jsdom has no WebGL.
vi.mock("maplibre-gl", () => ({
  default: {
    Map: class {
      handlers: Record<string, Handler> = {};
      constructor() {
        maps.push(this);
      }
      addControl() {}
      on(type: string, handler: Handler) {
        this.handlers[type] = handler;
      }
      getCanvas() {
        return { style: {} };
      }
      remove() {}
    },
    NavigationControl: class {},
    Marker: class {
      lngLat: [number, number] = [0, 0];
      handlers: Record<string, Handler> = {};
      constructor() {
        markers.push(this);
      }
      setLngLat(lngLat: [number, number]) {
        this.lngLat = lngLat;
        return this;
      }
      getLngLat() {
        return { lng: this.lngLat[0], lat: this.lngLat[1] };
      }
      addTo() {
        return this;
      }
      on(type: string, handler: Handler) {
        this.handlers[type] = handler;
      }
      remove() {}
    },
  },
}));

describe("location picker map", () => {
  it("reports a clicked point, pins it, and reports where the pin is dragged", () => {
    const onPick = vi.fn();
    const { rerender } = render(<LocationPickerMap value={null} onPick={onPick} onUnavailable={vi.fn()} />);

    maps.at(-1)!.handlers.click({ lngLat: { lng: 78.4747, lat: 17.3616 } });
    expect(onPick).toHaveBeenLastCalledWith([78.4747, 17.3616]);

    rerender(<LocationPickerMap value={[78.4747, 17.3616]} onPick={onPick} onUnavailable={vi.fn()} />);
    const pin = markers.at(-1)!;
    expect(pin.lngLat).toEqual([78.4747, 17.3616]);

    pin.lngLat = [78.48, 17.37];
    pin.handlers.dragend({});
    expect(onPick).toHaveBeenLastCalledWith([78.48, 17.37]);
  });
});
