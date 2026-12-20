import { describe, expect, it, vi } from "vitest";
import { fetchWaqiStation, parseWaqiFeed } from "./waqi-client.js";

// Shape copied from WAQI's documented /feed/@id response.
const okBody = {
  status: "ok",
  data: {
    aqi: 112,
    idx: 8182,
    dominentpol: "pm25",
    city: { geo: [17.4559, 78.4332], name: "Sanathnagar, Hyderabad, India" },
    iaqi: { pm25: { v: 112 }, pm10: { v: 67 }, t: { v: 24 } },
    time: { s: "2026-12-19 21:00:00", tz: "+05:30", iso: "2026-12-19T21:00:00+05:30" },
  },
};

describe("parseWaqiFeed", () => {
  it("maps a reading to platform fields, longitude first", () => {
    expect(parseWaqiFeed("8182", okBody)).toEqual({
      stationId: "8182",
      name: "Sanathnagar, Hyderabad, India",
      location: { type: "Point", coordinates: [78.4332, 17.4559] },
      aqi: 112,
      pm25: 112,
      pm10: 67,
      dominantPollutant: "pm25",
      observedAt: "2026-12-19T21:00:00+05:30",
    });
  });

  it("turns WAQI's '-' and missing values into null instead of zero", () => {
    const body = { status: "ok", data: { ...okBody.data, aqi: "-", iaqi: { pm25: { v: 40 } }, dominentpol: "" } };
    const reading = parseWaqiFeed("8182", body);
    expect(reading.aqi).toBeNull();
    expect(reading.pm10).toBeNull();
    expect(reading.dominantPollutant).toBeNull();
  });

  it("rejects WAQI errors and malformed bodies", () => {
    expect(() => parseWaqiFeed("1", { status: "error", data: "Unknown station" })).toThrow("Unknown station");
    expect(() => parseWaqiFeed("1", { status: "ok", data: { aqi: 3 } })).toThrow("unexpected format");
    expect(() => parseWaqiFeed("1", "<html>")).toThrow("unexpected format");
  });
});

describe("fetchWaqiStation", () => {
  it("never puts the token in an error message", async () => {
    const failing = vi.fn(async () => {
      throw new TypeError("fetch failed for https://api.waqi.info/feed/@1/?token=secret-token");
    });
    const attempt = fetchWaqiStation("1", "secret-token", failing as unknown as typeof fetch);
    await expect(attempt).rejects.toThrow("WAQI could not be reached.");
    await expect(attempt).rejects.not.toThrow("secret-token");
  });

  it("calls the station feed with the token", async () => {
    const fetchMock = vi.fn(async (_url: string) => Response.json(okBody));
    await fetchWaqiStation("8182", "abc", fetchMock as unknown as typeof fetch);
    expect(fetchMock).toHaveBeenCalledWith("https://api.waqi.info/feed/@8182/?token=abc", expect.anything());
  });
});
