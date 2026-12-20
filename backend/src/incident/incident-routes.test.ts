import request from "supertest";
import { describe, expect, it } from "vitest";
import { can } from "../account/roles.js";
import { createApp } from "../app.js";
import { HttpError } from "../lib/http-error.js";
import type { PhotoStore } from "../media/media-storage.js";
import { fakeAccounts, signedIn } from "../test/fake-accounts.js";
import type { IncidentRecord, IncidentRepository } from "./incident-repository.js";
import { allowedTransitions } from "./incident-transitions.js";

/**
 * An in-memory stand-in for the PostgreSQL repository. It scopes reads the way row level security does,
 * so the routes are tested without a database; supabase.integration.test.ts checks the real policies.
 */
function fakeRepository() {
  const records = new Map<string, IncidentRecord>();
  const visible = (actor: Parameters<IncidentRepository["list"]>[0], record: IncidentRecord) =>
    record.view.reporterId === actor.userId || can(actor, "incident.readAll");

  const repository: IncidentRepository = {
    async insert(actor, input) {
      const incidentId = `00000000-0000-4000-8000-${String(records.size + 1).padStart(12, "0")}`;
      const view = {
        incidentId,
        reportId: `WR-TEST${records.size + 1}`,
        reporterId: actor.userId,
        ...input,
        photos: [],
        status: "submitted" as const,
        latestRemark: null,
        createdAt: "2026-12-20T10:00:00.000Z",
        updatedAt: "2026-12-20T10:00:00.000Z",
      };
      records.set(incidentId, { view, history: [], photoPaths: new Map() });
      return view;
    },
    async list(actor, limit) {
      return [...records.values()].filter((record) => visible(actor, record)).map((record) => record.view).slice(0, limit);
    },
    async find(actor, incidentId) {
      const record = records.get(incidentId);
      return record && visible(actor, record) ? record : null;
    },
    async changeStatus(actor, incidentId, toStatus, reason) {
      const record = records.get(incidentId);
      if (!record || !visible(actor, record)) throw new HttpError(404, "No such report.");
      if (!allowedTransitions(actor, record.view.status).includes(toStatus)) throw new HttpError(409, "Not allowed.");
      record.history.push({ fromStatus: record.view.status, toStatus, reason, changedAt: "2026-12-20T11:00:00.000Z" });
      record.view = { ...record.view, status: toStatus, latestRemark: reason };
    },
    async ownPhotoCount(actor, incidentId) {
      const record = records.get(incidentId);
      return record && record.view.reporterId === actor.userId ? record.view.photos.length : null;
    },
    async addMedia(_actor, incidentId, media) {
      const record = records.get(incidentId)!;
      record.view.photos.push({ mediaId: media.mediaId, fileName: media.fileName });
      record.photoPaths.set(media.mediaId, media.storagePath);
    },
    async mediaPath(actor, mediaId) {
      for (const record of records.values()) {
        if (record.photoPaths.has(mediaId) && visible(actor, record)) return record.photoPaths.get(mediaId)!;
      }
      return null;
    },
    async countByStatus(actor) {
      const counts: Record<string, number> = {};
      for (const record of records.values()) if (visible(actor, record)) counts[record.view.status] = (counts[record.view.status] ?? 0) + 1;
      return counts;
    },
  };
  return { repository, records };
}

function fakePhotos() {
  const stored = new Map<string, Buffer>();
  const photos: PhotoStore = {
    async upload(path, bytes) {
      stored.set(path, bytes);
    },
    async remove(path) {
      stored.delete(path);
    },
    async signedUrl(path) {
      return stored.has(path) ? `https://storage.test/${path}?token=signed` : null;
    },
  };
  return { photos, stored };
}

function setup() {
  const accounts = fakeAccounts();
  const { repository, records } = fakeRepository();
  const { photos, stored } = fakePhotos();
  const server = createApp({ aqiService: null, classify: null, accounts: accounts.service, incidents: repository, photos });
  return { server, accounts, records, stored };
}

const validReport = {
  category: "roadsideDumping",
  description: "Construction rubble blocking half the footpath near the bus stop.",
  location: { coordinates: [78.4747, 17.3616], source: "deviceGps", accuracyMetres: 12 },
  address: "Charminar, Hyderabad",
};

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);

describe("reports need a session", () => {
  it("answers 401 on every report route when signed out", async () => {
    const { server } = setup();
    const id = "00000000-0000-4000-8000-000000000001";
    expect((await request(server).post("/api/incidents").send(validReport)).status).toBe(401);
    expect((await request(server).get("/api/incidents")).status).toBe(401);
    expect((await request(server).get(`/api/incidents/${id}`)).status).toBe(401);
    expect((await request(server).post(`/api/incidents/${id}/status`).send({ toStatus: "triaged", reason: "ok" })).status).toBe(401);
    expect((await request(server).post(`/api/incidents/${id}/media`).set("Content-Type", "image/png").send(PNG)).status).toBe(401);
    expect((await request(server).get("/api/analytics/summary")).status).toBe(401);
  });
});

describe("POST /api/incidents", () => {
  it("saves a valid report under the signed-in resident", async () => {
    const { server, accounts } = setup();
    const cookie = await signedIn(server, accounts, "asha@example.com", "resident");
    const response = await request(server).post("/api/incidents").set("Cookie", cookie).send(validReport);

    expect(response.status).toBe(201);
    const [profile] = accounts.profiles.values();
    expect(response.body).toMatchObject({ reportId: "WR-TEST1", reporterId: profile.userId, status: "submitted", photos: [] });
  });

  it("refuses a description shorter than 10 characters, and a location outside India", async () => {
    const { server, accounts, records } = setup();
    const cookie = await signedIn(server, accounts, "asha@example.com", "resident");
    const short = await request(server).post("/api/incidents").set("Cookie", cookie).send({ ...validReport, description: "too short" });
    expect(short.status).toBe(400);
    expect(short.body.message).toBe("Describe the waste in at least 10 characters.");
    const swapped = await request(server)
      .post("/api/incidents")
      .set("Cookie", cookie)
      .send({ ...validReport, location: { ...validReport.location, coordinates: [17.3616, 78.4747] } });
    expect(swapped.status).toBe(400);
    expect(records.size).toBe(0);
  });

  it("refuses roles that may not report", async () => {
    const { server, accounts } = setup();
    const cookie = await signedIn(server, accounts, "analyst@example.com", "analyst");
    expect((await request(server).post("/api/incidents").set("Cookie", cookie).send(validReport)).status).toBe(403);
  });
});

describe("reading reports", () => {
  it("shows a resident only their own reports, and staff all of them", async () => {
    const { server, accounts } = setup();
    const asha = await signedIn(server, accounts, "asha@example.com", "resident");
    const ravi = await signedIn(server, accounts, "ravi@example.com", "resident");
    const coordinator = await signedIn(server, accounts, "c@example.com", "coordinator");
    const ashaReport = (await request(server).post("/api/incidents").set("Cookie", asha).send(validReport)).body;
    await request(server).post("/api/incidents").set("Cookie", ravi).send(validReport);

    expect((await request(server).get("/api/incidents").set("Cookie", asha)).body).toHaveLength(1);
    expect((await request(server).get("/api/incidents").set("Cookie", coordinator)).body).toHaveLength(2);
    expect((await request(server).get(`/api/incidents/${ashaReport.incidentId}`).set("Cookie", ravi)).status).toBe(404);
    const own = await request(server).get(`/api/incidents/${ashaReport.incidentId}`).set("Cookie", asha);
    expect(own.status).toBe(200);
    expect(own.body.allowedTransitions).toEqual([]);
  });
});

describe("POST /api/incidents/:incidentId/status", () => {
  it("lets a coordinator move a report with a remark the reporter then sees", async () => {
    const { server, accounts } = setup();
    const asha = await signedIn(server, accounts, "asha@example.com", "resident");
    const coordinator = await signedIn(server, accounts, "c@example.com", "coordinator");
    const report = (await request(server).post("/api/incidents").set("Cookie", asha).send(validReport)).body;

    const before = await request(server).get(`/api/incidents/${report.incidentId}`).set("Cookie", coordinator);
    expect(before.body.allowedTransitions).toEqual(["triaged", "rejected", "duplicate"]);

    const moved = await request(server)
      .post(`/api/incidents/${report.incidentId}/status`)
      .set("Cookie", coordinator)
      .send({ toStatus: "triaged", reason: "Verified on site. Cleanup team informed." });
    expect(moved.status).toBe(200);
    expect(moved.body).toMatchObject({ status: "triaged", allowedTransitions: ["underReview", "rejected", "duplicate"] });

    const seen = await request(server).get(`/api/incidents/${report.incidentId}`).set("Cookie", asha);
    expect(seen.body).toMatchObject({ status: "triaged", latestRemark: "Verified on site. Cleanup team informed." });
    expect(seen.body.history).toEqual([expect.objectContaining({ fromStatus: "submitted", toStatus: "triaged" })]);
  });

  it("refuses residents, a move the table does not allow, and a missing remark", async () => {
    const { server, accounts } = setup();
    const asha = await signedIn(server, accounts, "asha@example.com", "resident");
    const coordinator = await signedIn(server, accounts, "c@example.com", "coordinator");
    const report = (await request(server).post("/api/incidents").set("Cookie", asha).send(validReport)).body;
    const url = `/api/incidents/${report.incidentId}/status`;

    expect((await request(server).post(url).set("Cookie", asha).send({ toStatus: "triaged", reason: "Mine" })).status).toBe(403);
    expect((await request(server).post(url).set("Cookie", coordinator).send({ toStatus: "resolved", reason: "Skip" })).status).toBe(409);
    expect((await request(server).post(url).set("Cookie", coordinator).send({ toStatus: "triaged", reason: " " })).status).toBe(400);
  });
});

describe("POST /api/incidents/:incidentId/media", () => {
  it("stores a photo under the reporter's folder and returns a signed link in the report", async () => {
    const { server, accounts, stored } = setup();
    const asha = await signedIn(server, accounts, "asha@example.com", "resident");
    const report = (await request(server).post("/api/incidents").set("Cookie", asha).send(validReport)).body;

    const upload = await request(server)
      .post(`/api/incidents/${report.incidentId}/media`)
      .set("Cookie", asha)
      .set("Content-Type", "image/png")
      .set("X-File-Name", encodeURIComponent("rubble pile.png"))
      .send(PNG);
    expect(upload.status).toBe(201);
    expect(upload.body.fileName).toBe("rubble pile.png");
    const [path] = stored.keys();
    expect(path).toBe(`${report.reporterId}/${report.incidentId}/${upload.body.mediaId}.png`);

    const detail = await request(server).get(`/api/incidents/${report.incidentId}`).set("Cookie", asha);
    expect(detail.body.photos).toEqual([{ mediaId: upload.body.mediaId, fileName: "rubble pile.png", url: expect.stringContaining("token=signed") }]);
  });

  it("refuses bytes that don't match their type, someone else's report, and a fifth photo", async () => {
    const { server, accounts } = setup();
    const asha = await signedIn(server, accounts, "asha@example.com", "resident");
    const ravi = await signedIn(server, accounts, "ravi@example.com", "resident");
    const report = (await request(server).post("/api/incidents").set("Cookie", asha).send(validReport)).body;
    const url = `/api/incidents/${report.incidentId}/media`;

    expect((await request(server).post(url).set("Cookie", asha).set("Content-Type", "image/jpeg").send(PNG)).status).toBe(415);
    expect((await request(server).post(url).set("Cookie", ravi).set("Content-Type", "image/png").send(PNG)).status).toBe(404);
    for (let photo = 0; photo < 4; photo += 1) {
      expect((await request(server).post(url).set("Cookie", asha).set("Content-Type", "image/png").send(PNG)).status).toBe(201);
    }
    expect((await request(server).post(url).set("Cookie", asha).set("Content-Type", "image/png").send(PNG)).status).toBe(409);
  });
});

describe("GET /api/analytics/summary", () => {
  it("counts a resident's own reports, and every report for staff, grouped into stages", async () => {
    const { server, accounts } = setup();
    const asha = await signedIn(server, accounts, "asha@example.com", "resident");
    const ravi = await signedIn(server, accounts, "ravi@example.com", "resident");
    const coordinator = await signedIn(server, accounts, "c@example.com", "coordinator");
    const report = (await request(server).post("/api/incidents").set("Cookie", asha).send(validReport)).body;
    await request(server).post("/api/incidents").set("Cookie", ravi).send(validReport);
    await request(server).post(`/api/incidents/${report.incidentId}/status`).set("Cookie", coordinator).send({ toStatus: "triaged", reason: "Seen" });

    const own = (await request(server).get("/api/analytics/summary").set("Cookie", asha)).body;
    expect(own).toMatchObject({ scope: "own", reports: { total: 1, byStage: { pending: 0, verified: 1 } } });
    expect(own.recent).toHaveLength(1);

    const all = (await request(server).get("/api/analytics/summary").set("Cookie", coordinator)).body;
    expect(all).toMatchObject({ scope: "all", reports: { total: 2, byStage: { pending: 1, verified: 1 }, byStatus: { submitted: 1, triaged: 1 } } });
  });
});
