import { describe, expect, it } from "vitest";
import { interpretPrompt } from "./interpret-prompt";

describe("interpretPrompt", () => {
  it("switches on each layer the request names and finds the place", () => {
    expect(interpretPrompt("Show hospitals, schools, and parks near Hyderabad.")).toEqual({
      layerIds: ["hospitals", "schools", "parks"],
      unavailableIds: [],
      place: "Hyderabad",
    });
  });

  it("uses the last place phrase", () => {
    expect(interpretPrompt("construction sites in the city near Kukatpally").place).toBe("Kukatpally");
  });

  it("treats a request with no layer words as a place search", () => {
    expect(interpretPrompt("Charminar")).toEqual({ layerIds: [], unavailableIds: [], place: "Charminar" });
  });

  it("reports layers the map can't show instead of guessing", () => {
    expect(interpretPrompt("Is there traffic congestion?")).toEqual({ layerIds: [], unavailableIds: ["traffic"], place: null });
  });

  it("doesn't match a keyword inside another word", () => {
    expect(interpretPrompt("parking near Ameerpet").layerIds).toEqual([]);
  });
});
