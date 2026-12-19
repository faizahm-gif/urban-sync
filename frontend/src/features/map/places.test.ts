import { describe, expect, it, vi } from "vitest";
import { buildOverpassQuery, fetchPlaces, geocodePlace, parseOverpassResponse } from "./places";

describe("buildOverpassQuery", () => {
  it("asks for each layer's tags inside the bounds, south-west first", () => {
    const query = buildOverpassQuery(["hospitals", "transit"], [78.4, 17.3, 78.5, 17.4]);
    expect(query).toContain('nwr["amenity"~"^(hospital|clinic)$"](17.30000,78.40000,17.40000,78.50000);');
    expect(query).toContain('nwr["railway"~"^(station|halt)$"]');
    expect(query.match(/out center tags 200;/g)).toHaveLength(2);
  });
});

describe("parseOverpassResponse", () => {
  it("places nodes at their point and ways at their centre, longitude first", () => {
    const places = parseOverpassResponse(
      {
        elements: [
          { type: "node", id: 1, lat: 17.4, lon: 78.45, tags: { amenity: "hospital", name: "City Hospital" } },
          { type: "way", id: 2, center: { lat: 17.41, lon: 78.46 }, tags: { leisure: "park" } },
        ],
      },
      ["hospitals", "parks"],
    );
    expect(places).toEqual([
      { id: "node/1", layerId: "hospitals", name: "City Hospital", location: [78.45, 17.4], tags: { amenity: "hospital", name: "City Hospital" } },
      { id: "way/2", layerId: "parks", name: "Unnamed park or garden", location: [78.46, 17.41], tags: { leisure: "park" } },
    ]);
  });

  it("drops elements without a position or outside the requested layers", () => {
    const places = parseOverpassResponse(
      {
        elements: [
          { type: "relation", id: 3, tags: { amenity: "school" } },
          { type: "node", id: 4, lat: 17.4, lon: 78.4, tags: { amenity: "school" } },
        ],
      },
      ["hospitals"],
    );
    expect(places).toEqual([]);
  });

  it("rejects a response that isn't an Overpass result", () => {
    expect(() => parseOverpassResponse({ error: "rate limited" }, ["hospitals"])).toThrow();
  });
});

describe("fetchPlaces", () => {
  it("moves on to the next server when one is busy", async () => {
    const fetchMock = vi.fn(async (url: string) =>
      url.includes("first")
        ? new Response(null, { status: 502 })
        : Response.json({ elements: [{ type: "node", id: 9, lat: 17.4, lon: 78.4, tags: { amenity: "clinic" } }] }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const places = await fetchPlaces(["hospitals"], [78.3, 17.3, 78.5, 17.5], undefined, ["https://first.example", "https://second.example"]);
    expect(places.map((place) => place.id)).toEqual(["node/9"]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("says every server is busy when none answers", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 504 })));
    await expect(fetchPlaces(["hospitals"], [78.3, 17.3, 78.5, 17.5], undefined, ["https://a.example", "https://b.example"])).rejects.toThrow(
      "Every OpenStreetMap server is busy",
    );
  });
});

describe("geocodePlace", () => {
  it("explains a failed search in a sentence", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("Failed to fetch"))));
    await expect(geocodePlace("Ameerpet")).rejects.toThrow("Place search couldn't reach OpenStreetMap. Try again in a moment.");
  });
});
