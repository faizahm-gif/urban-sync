import { describe, expect, it } from "vitest";
import { parsePhotonResponse } from "./place-suggestions";

describe("parsePhotonResponse", () => {
  it("turns Photon features into suggestions with bounds, south-west first", () => {
    const suggestions = parsePhotonResponse({
      features: [
        {
          geometry: { coordinates: [78.4483, 17.4375] },
          properties: { osm_type: "N", osm_id: 1, name: "Ameerpet", city: "Hyderabad", state: "Telangana", extent: [78.44, 17.45, 78.46, 17.43] },
        },
      ],
    });
    expect(suggestions).toEqual([
      {
        id: "N/1",
        title: "Ameerpet",
        context: "Hyderabad, Telangana",
        name: "Ameerpet, Hyderabad, Telangana",
        location: [78.4483, 17.4375],
        bounds: [78.44, 17.43, 78.46, 17.45],
      },
    ]);
  });

  it("skips nameless and position-less features and repeats", () => {
    const feature = { geometry: { coordinates: [78.4, 17.4] }, properties: { name: "Koti", city: "Hyderabad" } };
    const suggestions = parsePhotonResponse({
      features: [feature, feature, { geometry: { coordinates: [78.4, 17.4] }, properties: {} }, { properties: { name: "No position" } }],
    });
    expect(suggestions.map((suggestion) => suggestion.title)).toEqual(["Koti"]);
  });

  it("returns nothing for an unexpected body", () => {
    expect(parsePhotonResponse("<html>")).toEqual([]);
  });
});
