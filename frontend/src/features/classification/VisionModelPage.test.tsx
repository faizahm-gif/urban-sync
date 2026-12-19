import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeBackend, renderApp } from "../../test/render-app";

// jsdom has no canvas or image decoding, so the browser-side resize is replaced.
vi.mock("../../lib/resize-photo", () => ({
  resizePhoto: async (file: File) => ({ blob: new Blob([file], { type: "image/jpeg" }), width: 1000, height: 800 }),
}));

const mixedResult = {
  category: "mixedCd",
  confidence: 0.61,
  modelVersion: "zenodo-17447590-yolov11l",
  needsReview: false,
  detections: [
    { label: "Brick", category: "brickCeramic", confidence: 0.82, box: [10, 10, 200, 200] },
    { label: "Brick", category: "brickCeramic", confidence: 0.77, box: [300, 10, 500, 200] },
    { label: "Timber", category: "wood", confidence: 0.61, box: [10, 300, 400, 600] },
  ],
};

const photo = () => new File(["fake-bytes"], "site.jpg", { type: "image/jpeg" });

describe("vision model page", () => {
  beforeEach(() => {
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: () => "blob:photo", revokeObjectURL: () => {} }));
  });

  it("opens from the Waste & recovery menu with an empty state", async () => {
    renderApp("/vision-model");
    expect(screen.getByRole("heading", { level: 1, name: "Vision model" })).toBeInTheDocument();
    expect(screen.getByText(/No photo yet/)).toBeInTheDocument();
  });

  it("uploads a photo and lists the suggested category and every detected class", async () => {
    const fetchMock = fakeBackend({ "POST /api/classifications/preview": { status: 200, body: mixedResult } });
    const { user } = renderApp("/vision-model");
    await user.upload(screen.getByLabelText(/Upload a photo/), photo());

    const suggestion = await screen.findByRole("region", { name: "Suggested category" });
    expect(within(suggestion).getByText("Mixed C&D debris")).toBeInTheDocument();
    expect(within(suggestion).getByText("61%")).toBeInTheDocument();

    const classes = screen.getByRole("region", { name: "Detected classes" });
    expect(within(classes).getByText("2 found · up to 82%")).toBeInTheDocument();
    expect(within(classes).getByText("Timber")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Uploaded photo: site.jpg" })).toBeInTheDocument();

    const [, init] = fetchMock.mock.calls.find(([url]) => url === "/api/classifications/preview") ?? [];
    expect(init?.headers).toEqual({ "Content-Type": "image/jpeg" });
    expect(init?.body).toBeInstanceOf(Blob);
  });

  it("says when the model found nothing", async () => {
    fakeBackend({
      "POST /api/classifications/preview": {
        status: 200,
        body: { ...mixedResult, category: "unknown", confidence: 0, needsReview: true, detections: [] },
      },
    });
    const { user } = renderApp("/vision-model");
    await user.upload(screen.getByLabelText(/Upload a photo/), photo());
    expect(await screen.findByText("Unknown / other")).toBeInTheDocument();
    expect(screen.getByText(/would go to manual review/)).toBeInTheDocument();
    expect(screen.getByText(/Nothing recognised/)).toBeInTheDocument();
  });

  it("shows the server's message when the model is down", async () => {
    fakeBackend({
      "POST /api/classifications/preview": { status: 503, body: { message: "The vision model isn't answering right now." } },
    });
    const { user } = renderApp("/vision-model");
    await user.upload(screen.getByLabelText(/Upload a photo/), photo());
    expect(await screen.findByRole("alert")).toHaveTextContent("The vision model isn't answering right now.");
  });
});
