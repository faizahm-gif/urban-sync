import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { coordinatorUser, fakeBackend, renderApp, residentUser, signedInAs } from "../../test/render-app";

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

const report = {
  incidentId: "8a6f0c1e-2f55-4a59-9a43-1c6c3c0c7e11",
  reportId: "WR-3F9A2C",
  reporterId: "u-resident",
  category: "construction",
  description: "Broken bricks dumped across the footpath",
  location: { coordinates: [78.4747, 17.3616], source: "deviceGps", accuracyMetres: 12 },
  address: "Charminar, Hyderabad",
  photos: [],
  status: "actionInProgress",
  latestRemark: "Crew on the way.",
  createdAt: "2026-12-19T08:40:00Z",
  updatedAt: "2026-12-19T10:00:00Z",
};

const reportSummary = {
  scope: "all",
  reports: {
    total: 12,
    byStage: { pending: 3, verified: 4, inProgress: 2, resolved: 2, rejected: 1, closed: 0 },
    byStatus: { submitted: 3, triaged: 2, underReview: 1, assigned: 1, actionInProgress: 2, resolved: 2, rejected: 1, duplicate: 0, closed: 0 },
  },
  recent: [report],
};

const dashboardRoutes = {
  ...signedInAs(coordinatorUser),
  "GET /api/aqi": { status: 200, body: airQuality },
  "GET /api/analytics/summary": { status: 200, body: reportSummary },
};

describe("dashboard", () => {
  beforeEach(() => fakeBackend(dashboardRoutes));

  it("asks for sign-in first when nobody is signed in", async () => {
    fakeBackend({ "GET /api/aqi": { status: 200, body: airQuality } });
    renderApp("/dashboard");
    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
  });

  it("shows the live report numbers and links each recent submission to its page", async () => {
    renderApp("/dashboard");
    const figures = await screen.findByRole("list", { name: "All reports: key figures" });
    expect(within(figures).getByText("Total reports").parentElement).toHaveTextContent("12");
    expect(within(figures).getByText("Pending").parentElement).toHaveTextContent("3");
    expect(within(figures).getByText("Verified").parentElement).toHaveTextContent("4");
    const recent = screen.getByRole("region", { name: "Recent submissions" });
    expect(within(recent).getByRole("link", { name: "WR-3F9A2C" })).toHaveAttribute("href", `/reports/${report.incidentId}`);
    expect(within(recent).getByText("Action in progress")).toBeInTheDocument();
  });

  it("calls a resident's numbers their own", async () => {
    fakeBackend({ ...dashboardRoutes, ...signedInAs(residentUser), "GET /api/analytics/summary": { status: 200, body: { ...reportSummary, scope: "own" } } });
    renderApp("/dashboard");
    expect(await screen.findByRole("list", { name: "Your reports: key figures" })).toBeInTheDocument();
  });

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
    const incidents = await screen.findByRole("region", { name: "Recent submissions" });
    expect(within(incidents).getByText("Action in progress")).toBeInTheDocument();
    const hotspots = screen.getByRole("region", { name: "Dust hotspots" });
    expect(within(hotspots).getByText("Insufficient data")).toBeInTheDocument();
  });

  it("offers a retry when air quality can't be loaded", async () => {
    fakeBackend({ ...dashboardRoutes, "GET /api/aqi": { status: 503, body: { message: "WAQI is down" } } });
    renderApp("/dashboard");
    const monitoring = await screen.findByRole("region", { name: "Air-quality monitoring" });
    expect(await within(monitoring).findByRole("alert", {}, { timeout: 4000 })).toHaveTextContent("WAQI is down");
    expect(within(monitoring).getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
