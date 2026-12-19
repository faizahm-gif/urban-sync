import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { fakeBackend, renderApp } from "../../test/render-app";

const airQuality = {
  refreshedAt: "2026-12-19T15:30:00Z",
  dataSource: "reported",
  scale: "usEpaAqi",
  attribution: "World Air Quality Index Project",
  stations: [
    {
      status: "ok",
      stationId: "8182",
      name: "Sanathnagar, Hyderabad",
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

describe("dashboard", () => {
  beforeEach(() => fakeBackend({ "GET /api/aqi": { status: 200, body: airQuality } }));

  it("opens from the navigation and labels its sample records as demo data", async () => {
    const { user } = renderApp();
    await user.click(screen.getAllByRole("link", { name: "Dashboard" })[0]);
    expect(screen.getByRole("heading", { level: 1, name: "Dust and recovery at a glance" })).toBeInTheDocument();
    expect(await screen.findByRole("note")).toHaveTextContent("Demo data");
  });

  it("shows live station readings and counts the stations reporting", async () => {
    renderApp("/dashboard");
    const monitoring = await screen.findByRole("region", { name: "Air-quality monitoring" });
    expect(await within(monitoring).findByText("Sanathnagar, Hyderabad")).toBeInTheDocument();
    expect(within(monitoring).getByText("Unavailable: WAQI could not be reached.")).toBeInTheDocument();
    expect(screen.getByText("1 of 2")).toBeInTheDocument();
  });

  it("pairs every status with a text label, not colour alone", async () => {
    renderApp("/dashboard");
    const incidents = await screen.findByRole("region", { name: "Recent dust incidents" });
    expect(within(incidents).getByText("Action in progress")).toBeInTheDocument();
    const hotspots = screen.getByRole("region", { name: "Dust hotspots" });
    expect(within(hotspots).getByText("Insufficient data")).toBeInTheDocument();
  });

  it("offers a retry when air quality can't be loaded", async () => {
    fakeBackend({ "GET /api/aqi": { status: 503, body: { message: "WAQI is down" } } });
    renderApp("/dashboard");
    const monitoring = await screen.findByRole("region", { name: "Air-quality monitoring" });
    expect(await within(monitoring).findByRole("alert", {}, { timeout: 4000 })).toHaveTextContent("WAQI is down");
    expect(within(monitoring).getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
