import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "./app.js";
import { createAqiService } from "./station/aqi-service.js";

describe("GET /api/aqi", () => {
  it("returns every station's reading", async () => {
    const service = createAqiService(
      async (id) => ({
        stationId: id,
        name: `Station ${id}`,
        location: { type: "Point", coordinates: [78.4, 17.4] },
        aqi: 70,
        pm25: 70,
        pm10: 40,
        dominantPollutant: "pm25",
        observedAt: null,
      }),
      { stations: [{ waqiId: "7022", name: "Hyderabad US Consulate" }] },
    );
    const response = await request(createApp({ aqiService: service, classify: null })).get("/api/aqi");
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ dataSource: "reported", scale: "usEpaAqi", stations: [{ stationId: "7022", aqi: 70, status: "ok" }] });
  });

  it("answers 503 with a clear message when no WAQI token is set", async () => {
    const response = await request(createApp({ aqiService: null, classify: null })).get("/api/aqi");
    expect(response.status).toBe(503);
    expect(response.body.message).toContain("WAQI_TOKEN");
  });

  it("answers 404 for unknown API routes", async () => {
    expect((await request(createApp({ aqiService: null, classify: null })).get("/api/nowhere")).status).toBe(404);
  });
});
