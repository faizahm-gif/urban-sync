import { describe, expect, it } from "vitest";
import { aqiColor, COVERAGE_LIMIT_KM, heatmapBounds, heatmapPixels, interpolateAqi } from "./aqi-heatmap";

const malakpet = { location: [78.5, 17.37] as [number, number], aqi: 60 };
const sanathnagar = { location: [78.44, 17.46] as [number, number], aqi: 160 };

describe("interpolateAqi", () => {
  it("gives a station's own reading on top of it", () => {
    expect(interpolateAqi([malakpet, sanathnagar], malakpet.location)).toEqual({ aqi: 60, coverage: 1 });
  });

  it("blends between stations, closer stations counting more", () => {
    const nearMalakpet = interpolateAqi([malakpet, sanathnagar], [78.49, 17.385])!;
    expect(nearMalakpet.aqi).toBeGreaterThan(60);
    expect(nearMalakpet.aqi).toBeLessThan(110);
    const midway = interpolateAqi([malakpet, sanathnagar], [78.47, 17.415])!;
    expect(midway.aqi).toBeCloseTo(110, 0);
  });

  it("fades out far from every station instead of inventing readings", () => {
    const far = interpolateAqi([malakpet], [78.5 + 0.3, 17.37])!; // about 32 km east
    expect(far.coverage).toBe(0);
    expect(COVERAGE_LIMIT_KM).toBeLessThan(32);
  });

  it("has nothing to show without stations", () => {
    expect(interpolateAqi([], [78.5, 17.4])).toBeNull();
    expect(heatmapBounds([])).toBeNull();
  });
});

describe("aqiColor", () => {
  it("uses the band colours and gets more opaque as AQI rises", () => {
    expect(aqiColor(25).rgb).toEqual([0x00, 0xe4, 0x00]);
    expect(aqiColor(100).rgb).toEqual([0xff, 0xff, 0x00]);
    expect(aqiColor(200).rgb).toEqual([0xff, 0x00, 0x00]);
    expect(aqiColor(25).alpha).toBeLessThan(aqiColor(150).alpha);
    expect(aqiColor(150).alpha).toBeLessThan(aqiColor(300).alpha);
  });

  it("blends smoothly between bands", () => {
    expect(aqiColor(125).rgb).toEqual([0xff, Math.round((0xff + 0x7e) / 2), 0x00]);
  });
});

describe("heatmapPixels", () => {
  it("paints the stations' area and leaves uncovered corners transparent", () => {
    const bounds = heatmapBounds([malakpet])!;
    const pixels = heatmapPixels([malakpet], bounds, 21);
    const centre = (10 * 21 + 10) * 4;
    expect(pixels[centre + 3]).toBeGreaterThan(0);
    expect(pixels[3]).toBe(0); // top-left corner is ~30 km away
  });
});
