import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import type { IncidentRepository } from "./incident-repository.js";
import type { CreateIncidentInput, IncidentView } from "./incident-schema.js";

/** An in-memory stand-in for the PostgreSQL repository, so the routes are tested without a database. */
function fakeRepository() {
  const saved: IncidentView[] = [];
  const repository: IncidentRepository = {
    async insert(input: CreateIncidentInput) {
      const view: IncidentView = {
        incidentId: `id-${saved.length + 1}`,
        reportId: `WR-TEST${saved.length + 1}`,
        category: input.category,
        description: input.description,
        location: { coordinates: input.location.coordinates, source: input.location.source, accuracyMetres: input.location.accuracyMetres },
        address: input.address,
        photos: input.photos,
        status: "submitted",
        createdAt: "2026-12-20T10:00:00.000Z",
      };
      saved.unshift(view);
      return view;
    },
    async list(limit) {
      return saved.slice(0, limit);
    },
  };
  return { repository, saved };
}

const validReport = {
  category: "roadsideDumping",
  description: "Construction rubble blocking half the footpath near the bus stop.",
  location: { coordinates: [78.4747, 17.3616], source: "deviceGps", accuracyMetres: 12 },
  address: "Charminar, Hyderabad",
  photos: [{ name: "rubble.jpg" }],
};

describe("POST /api/incidents", () => {
  it("saves a valid report and answers 201 with the stored record", async () => {
    const { repository, saved } = fakeRepository();
    const response = await request(createApp({ aqiService: null, classify: null, incidents: repository }))
      .post("/api/incidents")
      .send(validReport);

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      reportId: "WR-TEST1",
      category: "roadsideDumping",
      status: "submitted",
      location: { coordinates: [78.4747, 17.3616], source: "deviceGps" },
      photos: [{ name: "rubble.jpg" }],
    });
    expect(saved).toHaveLength(1);
  });

  it("refuses a description shorter than 10 characters", async () => {
    const { repository, saved } = fakeRepository();
    const response = await request(createApp({ aqiService: null, classify: null, incidents: repository }))
      .post("/api/incidents")
      .send({ ...validReport, description: "too short" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Describe the waste in at least 10 characters.");
    expect(saved).toHaveLength(0);
  });

  it("refuses a category the Report page does not offer", async () => {
    const response = await request(createApp({ aqiService: null, classify: null, incidents: fakeRepository().repository }))
      .post("/api/incidents")
      .send({ ...validReport, category: "metal" });
    expect(response.status).toBe(400);
  });

  it("refuses a location outside India, so latitude and longitude swapped by mistake are caught", async () => {
    const response = await request(createApp({ aqiService: null, classify: null, incidents: fakeRepository().repository }))
      .post("/api/incidents")
      .send({ ...validReport, location: { ...validReport.location, coordinates: [17.3616, 78.4747] } });
    expect(response.status).toBe(400);
    expect(response.body.message).toBe("The location must be inside India.");
  });

  it("refuses more than four photos", async () => {
    const response = await request(createApp({ aqiService: null, classify: null, incidents: fakeRepository().repository }))
      .post("/api/incidents")
      .send({ ...validReport, photos: Array.from({ length: 5 }, (_, i) => ({ name: `p${i}.jpg` })) });
    expect(response.status).toBe(400);
  });

  it("answers 503 when no database is configured", async () => {
    const response = await request(createApp({ aqiService: null, classify: null })).post("/api/incidents").send(validReport);
    expect(response.status).toBe(503);
    expect(response.body.message).toContain("DATABASE_URL");
  });
});

describe("GET /api/incidents", () => {
  it("lists saved reports, newest first", async () => {
    const { repository } = fakeRepository();
    const app = createApp({ aqiService: null, classify: null, incidents: repository });
    await request(app).post("/api/incidents").send(validReport);
    await request(app).post("/api/incidents").send({ ...validReport, description: "A second report about plastic waste." });

    const response = await request(app).get("/api/incidents");
    expect(response.status).toBe(200);
    expect(response.body.map((report: IncidentView) => report.reportId)).toEqual(["WR-TEST2", "WR-TEST1"]);
  });
});
