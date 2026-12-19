import { fireEvent, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderApp, residentUser } from "../../test/render-app";

// jsdom can't decode images, so the browser-side resize hands the file straight back.
vi.mock("../../lib/resize-photo", () => ({ resizePhoto: async (file: File) => ({ blob: file, width: 800, height: 600 }) }));

// jsdom has no WebGL, so both maps report themselves unavailable and the lists carry the reports.
vi.mock("maplibre-gl", () => ({
  default: {
    Map: class {
      constructor() {
        throw new Error("WebGL is not available");
      }
    },
  },
}));

const CHARMINAR: GeolocationCoordinates = { latitude: 17.3616, longitude: 78.4747, accuracy: 12 } as GeolocationCoordinates;
const ADDRESS = "Charminar, Ghansi Bazaar, Hyderabad, Telangana, India";

type SavedReport = { incidentId: string; photos: { mediaId: string; fileName: string }[] };

/**
 * A fake backend with a signed-in resident. It keeps posted reports and uploaded photos,
 * so the list and the map read back what the form saved. Pass `signedIn: false` for a visitor.
 */
function stubNetwork({ signedIn = true } = {}) {
  const saved: SavedReport[] = [];
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.includes("/reverse?")) return Response.json({ display_name: ADDRESS });
    if (url === "/api/auth/me") return signedIn ? Response.json(residentUser) : Response.json({ message: "Sign in" }, { status: 401 });
    const upload = url.match(/\/incidents\/([^/]+)\/media$/);
    if (upload && init?.method === "POST") {
      const photo = { mediaId: `media-${saved.length}`, fileName: decodeURIComponent(new Headers(init.headers).get("X-File-Name") ?? "") };
      saved.find((report) => report.incidentId === upload[1])?.photos.push(photo);
      return Response.json(photo, { status: 201 });
    }
    if (url.endsWith("/incidents") && init?.method === "POST") {
      const body = JSON.parse(String(init.body)) as Record<string, unknown>;
      const view = {
        ...body,
        incidentId: "incident-1",
        reportId: "WR-3F9A2C",
        reporterId: residentUser.userId,
        photos: [],
        status: "submitted",
        latestRemark: null,
        createdAt: "2026-12-20T10:00:00.000Z",
        updatedAt: "2026-12-20T10:00:00.000Z",
      };
      saved.unshift(view);
      return Response.json(view, { status: 201 });
    }
    if (url.endsWith("/incidents")) return Response.json(saved);
    return Response.json({ message: "Unavailable" }, { status: 503 });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function stubGeolocation(result: { ok: true } | { ok: false; code: number }) {
  vi.stubGlobal("navigator", {
    ...navigator,
    geolocation: {
      getCurrentPosition: (success: PositionCallback, failure: PositionErrorCallback) => {
        if (result.ok) success({ coords: CHARMINAR, timestamp: Date.now() } as GeolocationPosition);
        else failure({ code: result.code, PERMISSION_DENIED: 1, message: "denied" } as GeolocationPositionError);
      },
    },
  });
}

describe("community waste reporting", () => {
  beforeEach(() => {
    stubNetwork();
    let next = 0;
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: () => `blob:photo-${++next}`, revokeObjectURL: vi.fn() }));
  });

  it("asks a visitor to sign in first, then returns to the Report page", async () => {
    stubNetwork({ signedIn: false });
    renderApp("/report");
    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
  });

  it("opens the form from the Report card and asks for every required field", async () => {
    const { user } = renderApp("/report");
    expect(await screen.findByRole("heading", { name: "Report Waste in Your Area" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Submit a Report" }));

    await user.click(screen.getByRole("button", { name: "Submit report" }));
    expect(screen.getByText("Choose a waste category.")).toBeInTheDocument();
    expect(screen.getByText("Describe the waste in at least 10 characters.")).toBeInTheDocument();
    expect(screen.getByText(/Add a location/)).toBeInTheDocument();
    expect(screen.queryByText("✓ Report submitted")).not.toBeInTheDocument();
  });

  it("lists all eight waste categories", async () => {
    const { user } = renderApp("/report");
    await user.click(await screen.findByRole("button", { name: "Submit a Report" }));
    const options = within(screen.getByLabelText(/Waste category/)).getAllByRole("option").slice(1);
    expect(options.map((option) => option.textContent)).toEqual([
      "Construction waste",
      "Household garbage",
      "Plastic waste",
      "E-waste",
      "Industrial waste",
      "Biomedical waste",
      "Roadside dumping",
      "Other",
    ]);
  });

  it("submits a report with location and photo, then shows it on the map", async () => {
    stubGeolocation({ ok: true });
    const fetchMock = stubNetwork();
    const { user } = renderApp("/report");
    await user.click(await screen.findByRole("button", { name: "Submit a Report" }));

    await user.selectOptions(screen.getByLabelText(/Waste category/), "construction");
    await user.type(screen.getByLabelText(/Description/), "Broken bricks dumped across the footpath");
    await user.click(screen.getByRole("button", { name: "Use my current location" }));
    expect(screen.getByText(/17\.36160, 78\.47470/)).toBeInTheDocument();
    expect(await screen.findByText(ADDRESS)).toBeInTheDocument();

    const photoInput = screen.getByLabelText(/Photographs/);
    await user.upload(photoInput, [
      new File(["a"], "pile.jpg", { type: "image/jpeg" }),
      new File(["b"], "road.png", { type: "image/png" }),
    ]);
    expect(screen.getByAltText("Preview of pile.jpg")).toHaveAttribute("src", "blob:photo-1");
    await user.click(screen.getByRole("button", { name: "Remove road.png" }));
    expect(screen.queryByAltText("Preview of road.png")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Submit report" }));
    // The report is saved on the server first, so the confirmation appears once the request succeeds.
    const confirmation = (await screen.findByText("✓ Report submitted")).closest("section")!;
    expect(confirmation).toHaveTextContent(/WR-[0-9A-F]{6}/);
    expect(confirmation).toHaveTextContent("Pending");
    expect(confirmation).not.toHaveTextContent("didn't upload");
    const upload = fetchMock.mock.calls.find(([url]) => String(url).endsWith("/incidents/incident-1/media"));
    expect(upload?.[1]?.body).toBeInstanceOf(File);

    await user.click(screen.getByRole("link", { name: "View on the map" }));
    const details = await screen.findByRole("region", { name: "Construction waste" });
    expect(details).toHaveTextContent("Broken bricks dumped across the footpath");
    expect(details).toHaveTextContent(ADDRESS);
    expect(details).toHaveTextContent("Pending");
    expect(details).toHaveTextContent("Photos: pile.jpg");

    const layerSwitch = screen.getByRole("checkbox", { name: /Community waste reports/ });
    expect(layerSwitch).toBeChecked();
    await user.click(layerSwitch);
    expect(screen.queryByRole("region", { name: "Construction waste" })).not.toBeInTheDocument();
  });

  it("explains a refused location permission", async () => {
    stubGeolocation({ ok: false, code: 1 });
    const { user } = renderApp("/report");
    await user.click(await screen.findByRole("button", { name: "Submit a Report" }));
    await user.click(screen.getByRole("button", { name: "Use my current location" }));
    expect(screen.getByText(/Location permission was refused/)).toBeInTheDocument();
  });

  it("refuses photos that aren't JPG or PNG", async () => {
    const { user } = renderApp("/report");
    await user.click(await screen.findByRole("button", { name: "Submit a Report" }));
    fireEvent.change(screen.getByLabelText(/Photographs/), {
      target: { files: [new File(["x"], "notes.pdf", { type: "application/pdf" })] },
    });
    expect(screen.getByText("notes.pdf isn't a JPG or PNG image.")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("offers the map picker and says when the map can't be drawn", async () => {
    const { user } = renderApp("/report");
    await user.click(await screen.findByRole("button", { name: "Submit a Report" }));
    await user.click(screen.getByRole("button", { name: "Select location on map" }));
    expect(await screen.findByText(/can't be drawn in this browser/)).toBeInTheDocument();
  });
});
