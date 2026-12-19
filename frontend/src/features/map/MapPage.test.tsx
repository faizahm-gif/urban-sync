import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderApp } from "../../test/render-app";

// jsdom has no WebGL, so the map reports itself unavailable and the panel carries the results.
vi.mock("maplibre-gl", () => ({
  default: {
    Map: class {
      constructor() {
        throw new Error("WebGL is not available");
      }
    },
  },
}));

const overpassBody = {
  elements: [
    {
      type: "node",
      id: 101,
      lat: 17.437,
      lon: 78.448,
      tags: { amenity: "hospital", name: "Ameerpet Hospital", "addr:street": "SR Nagar Main Road", opening_hours: "24/7" },
    },
    { type: "way", id: 202, center: { lat: 17.436, lon: 78.45 }, tags: { leisure: "park", name: "Ameerpet Park" } },
    { type: "way", id: 303, center: { lat: 17.4559, lon: 78.4332 }, tags: { landuse: "construction", name: "Sanathnagar Site" } },
  ],
};

const photonBody = {
  features: [
    {
      geometry: { coordinates: [78.4483, 17.4375] },
      properties: { osm_type: "N", osm_id: 1, name: "Ameerpet", city: "Hyderabad", state: "Telangana" },
    },
  ],
};

const aqiBody = {
  refreshedAt: "2026-12-19T15:30:00Z",
  dataSource: "reported",
  scale: "usEpaAqi",
  attribution: "World Air Quality Index Project (waqi.info) and the originating monitoring agencies",
  stations: [
    {
      status: "ok",
      stationId: "8182",
      name: "Sanathnagar, Hyderabad, India",
      location: { type: "Point", coordinates: [78.4332, 17.4559] },
      aqi: 112,
      pm25: 112,
      pm10: 67,
      dominantPollutant: "pm25",
      observedAt: "2026-12-19T21:00:00+05:30",
      fetchedAt: "2026-12-19T15:30:00Z",
      stale: false,
    },
    { status: "unavailable", stationId: "14126", name: "IITH Kandi", reason: "WAQI could not be reached." },
  ],
};

// Readings in the fixture are "now", so the page treats them as current.
aqiBody.stations[0] = { ...aqiBody.stations[0], observedAt: new Date().toISOString() } as (typeof aqiBody.stations)[0];

function stubOpenStreetMap() {
  const fetchMock = vi.fn(async (url: string) => {
    if (url.includes("nominatim")) {
      return Response.json([
        { lat: "17.4375", lon: "78.4483", display_name: "Ameerpet, Hyderabad, Telangana, India", boundingbox: ["17.42", "17.45", "78.43", "78.46"] },
      ]);
    }
    if (url.includes("overpass")) return Response.json(overpassBody);
    if (url.includes("photon")) return Response.json(photonBody);
    if (url.startsWith("/api/aqi")) return Response.json(aqiBody);
    return new Response(null, { status: 401 });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("interactive map", () => {
  beforeEach(() => {
    stubOpenStreetMap();
  });

  it("answers a request with real places from OpenStreetMap and shows their details", async () => {
    const { user } = renderApp("/map");
    await screen.findByText("The map can't be drawn in this browser");

    await user.type(screen.getByLabelText("Ask the map"), "Show hospitals and parks near Ameerpet");
    await user.click(screen.getByRole("button", { name: "Show on map" }));

    expect(await screen.findByText(/Found 1 hospital or clinic and 1 park or garden around Ameerpet/)).toBeInTheDocument();
    const panel = screen.getByRole("complementary", { name: "Map layers and places" });
    expect(within(panel).getByRole("checkbox", { name: /Hospitals and clinics/ })).toBeChecked();

    await user.click(within(panel).getByRole("button", { name: /Ameerpet Hospital/ }));
    const details = screen.getByRole("region", { name: "Ameerpet Hospital" });
    expect(within(details).getByText("24/7")).toBeInTheDocument();
    expect(within(details).getByRole("link", { name: "View on OpenStreetMap" })).toHaveAttribute(
      "href",
      "https://www.openstreetmap.org/node/101",
    );
  });

  it("says plainly when it can't show a layer", async () => {
    const { user } = renderApp("/map");
    await user.type(await screen.findByLabelText("Ask the map"), "Where is the traffic congestion?");
    await user.click(screen.getByRole("button", { name: "Show on map" }));
    expect(screen.getByRole("status")).toHaveTextContent("Traffic congestion: Needs a live traffic feed");
  });

  it("runs the address typed on the home page", async () => {
    renderApp("/map?address=Ameerpet");
    expect(await screen.findByText(/Here's Ameerpet/)).toBeInTheDocument();
  });

  it("suggests matching place names while typing and searches the one picked", async () => {
    const { user } = renderApp("/map");
    await user.type(await screen.findByLabelText("Ask the map"), "parks near Ameer");
    const option = await screen.findByRole("option", { name: /Ameerpet/ });
    expect(option).toHaveTextContent("Hyderabad, Telangana");

    await user.click(option);
    expect(screen.getByLabelText("Ask the map")).toHaveValue("parks near Ameerpet");
    expect(await screen.findByText(/around Ameerpet/)).toBeInTheDocument();
  });

  it("names the nearest live air-quality station for a searched area", async () => {
    renderApp("/map?address=Ameerpet");
    expect(await screen.findByText(/Nearest air-quality station: Sanathnagar, Hyderabad, India, 2\.\d km away, AQI 112 \(Unhealthy for sensitive groups\)/)).toBeInTheDocument();

    const panel = screen.getByRole("complementary", { name: "Map layers and places" });
    expect(within(panel).getByRole("checkbox", { name: /Monitoring stations/ })).toBeChecked();
    expect(within(panel).getByText(/Not available: WAQI could not be reached/)).toBeInTheDocument();
  });

  it("opens a station's measured readings", async () => {
    const { user } = renderApp("/map");
    const panel = await screen.findByRole("complementary", { name: "Map layers and places" });
    await user.click(within(panel).getByRole("checkbox", { name: /Monitoring stations/ }));
    await user.click(await within(panel).findByRole("button", { name: /Sanathnagar/ }));

    const details = screen.getByRole("region", { name: "Sanathnagar, Hyderabad, India" });
    expect(within(details).getByText("PM10 sub-index").nextSibling).toHaveTextContent("67");
    expect(within(details).getByText("Main pollutant").nextSibling).toHaveTextContent("PM2.5");
  });

  it("labels a construction site's dust figure as an estimate from the nearest station's PM10", async () => {
    const { user } = renderApp("/map");
    const panel = await screen.findByRole("complementary", { name: "Map layers and places" });
    await user.click(within(panel).getByRole("checkbox", { name: /Construction sites/ }));
    await user.click(await within(panel).findByRole("button", { name: /Sanathnagar Site/ }));

    const estimate = screen.getByRole("region", { name: "Estimated Construction Dust Exposure" });
    // The site sits on the station, so the distance is 0 km and the estimate is 67 ÷ (0 + 1).
    expect(estimate).toHaveTextContent("67.0 index points");
    expect(estimate).toHaveTextContent("not a measurement of dust from this site");
  });
});
