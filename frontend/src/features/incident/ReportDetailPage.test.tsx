import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { coordinatorUser, fakeBackend, renderApp, residentUser, signedInAs } from "../../test/render-app";

const incidentId = "8a6f0c1e-2f55-4a59-9a43-1c6c3c0c7e11";
const detail = {
  incidentId,
  reportId: "WR-3F9A2C",
  reporterId: "u-resident",
  category: "construction",
  description: "Broken bricks dumped across the footpath",
  location: { coordinates: [78.4747, 17.3616], source: "deviceGps", accuracyMetres: 12 },
  address: "Charminar, Hyderabad",
  photos: [{ mediaId: "m1", fileName: "pile.jpg", url: "https://storage.test/pile.jpg?token=signed" }],
  status: "submitted",
  latestRemark: null,
  createdAt: "2026-12-19T08:40:00Z",
  updatedAt: "2026-12-19T08:40:00Z",
  history: [],
  allowedTransitions: [],
};

describe("report detail page", () => {
  it("shows a resident their report, photo and status, with no status form", async () => {
    fakeBackend({ ...signedInAs(residentUser), [`GET /api/incidents/${incidentId}`]: { status: 200, body: detail } });
    renderApp(`/reports/${incidentId}`);
    expect(await screen.findByRole("heading", { level: 1, name: "Construction waste" })).toBeInTheDocument();
    expect(screen.getByAltText("Photo pile.jpg")).toHaveAttribute("src", detail.photos[0].url);
    expect(screen.getByText("Not reviewed yet. GHMC staff will update the status here.")).toBeInTheDocument();
    expect(screen.queryByRole("form", { name: "Update status" })).not.toBeInTheDocument();
  });

  it("says plainly when the report can't be seen", async () => {
    fakeBackend({ ...signedInAs(residentUser), [`GET /api/incidents/${incidentId}`]: { status: 404, body: { message: "No such report." } } });
    renderApp(`/reports/${incidentId}`);
    expect(await screen.findByRole("alert")).toHaveTextContent("isn't one you can see");
  });

  it("lets a coordinator move the report with a required remark, offering only the allowed statuses", async () => {
    const updated = {
      ...detail,
      status: "triaged",
      latestRemark: "Verified on site.",
      history: [{ fromStatus: "submitted", toStatus: "triaged", reason: "Verified on site.", changedAt: "2026-12-19T09:00:00Z" }],
      allowedTransitions: ["underReview", "rejected", "duplicate"],
    };
    const fetchMock = fakeBackend({
      ...signedInAs(coordinatorUser),
      [`GET /api/incidents/${incidentId}`]: { status: 200, body: { ...detail, allowedTransitions: ["triaged", "rejected", "duplicate"] } },
      [`POST /api/incidents/${incidentId}/status`]: { status: 200, body: updated },
    });
    const { user } = renderApp(`/reports/${incidentId}`);

    const form = await screen.findByRole("form", { name: "Update status" });
    const options = within(form).getAllByRole("option").map((option) => option.textContent);
    expect(options).toEqual(["Triaged", "Rejected", "Duplicate"]);
    const submit = within(form).getByRole("button", { name: "Update status" });
    expect(submit).toBeDisabled();
    await user.type(within(form).getByLabelText(/Remark for the reporter/), "Verified on site.");
    await user.click(submit);

    expect(await screen.findByText("Status updated. The reporter sees your remark.")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Status history and remarks" })).toHaveTextContent("Verified on site.");
    const call = fetchMock.mock.calls.find(([url]) => url === `/api/incidents/${incidentId}/status`);
    expect(JSON.parse(String(call?.[1]?.body))).toEqual({ toStatus: "triaged", reason: "Verified on site." });
  });
});
