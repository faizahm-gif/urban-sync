import { distanceKm, type StationReading } from "./air-quality";
import type { Bounds } from "./places";

/**
 * AQI heatmap: an interpolated picture of air quality between Hyderabad's monitoring stations.
 *
 * Each grid cell takes an inverse-distance-weighted (IDW) average of every station's AQI:
 *
 *   AQI(cell) = Σ (AQI_i / d_i²) / Σ (1 / d_i²)
 *
 * where d_i is the cell's distance in km to station i. Near a station the cell takes that station's
 * reading. Between stations it blends smoothly, with no sharp borders. It is an estimate between
 * measurements, not a measurement: only the station points are measured. Cells far from every
 * station fade out (see COVERAGE_*), so the map doesn't claim air quality where nothing is measured.
 */

/** Full opacity within this distance of the nearest station. */
export const COVERAGE_FULL_KM = 8;
/** No overlay beyond this distance from the nearest station. */
export const COVERAGE_LIMIT_KM = 20;
/** How far the heatmap image extends around the stations. */
const MARGIN_DEGREES = 0.2;
const IDW_POWER = 2;

type MeasuredStation = { location: [number, number]; aqi: number };

/** Stations with an AQI reading, the only ones the heatmap uses. */
export function measuredStations(stations: StationReading[]): MeasuredStation[] {
  return stations.flatMap((station) => (station.aqi === null ? [] : [{ location: station.location.coordinates, aqi: station.aqi }]));
}

/** The area the heatmap image covers: all stations plus a margin. */
export function heatmapBounds(stations: MeasuredStation[]): Bounds | null {
  if (stations.length === 0) return null;
  const lngs = stations.map((station) => station.location[0]);
  const lats = stations.map((station) => station.location[1]);
  return [
    Math.min(...lngs) - MARGIN_DEGREES,
    Math.min(...lats) - MARGIN_DEGREES,
    Math.max(...lngs) + MARGIN_DEGREES,
    Math.max(...lats) + MARGIN_DEGREES,
  ];
}

/** Interpolated AQI and how much of the overlay to show (0 to 1) at one point. */
export function interpolateAqi(stations: MeasuredStation[], point: [number, number]): { aqi: number; coverage: number } | null {
  if (stations.length === 0) return null;
  let weightSum = 0;
  let valueSum = 0;
  let nearest = Infinity;
  for (const station of stations) {
    const distance = distanceKm(point, station.location);
    nearest = Math.min(nearest, distance);
    if (distance < 0.05) return { aqi: station.aqi, coverage: 1 }; // On top of the station: its own reading.
    const weight = 1 / distance ** IDW_POWER;
    weightSum += weight;
    valueSum += weight * station.aqi;
  }
  const coverage =
    nearest <= COVERAGE_FULL_KM ? 1 : Math.max(0, 1 - (nearest - COVERAGE_FULL_KM) / (COVERAGE_LIMIT_KM - COVERAGE_FULL_KM));
  return { aqi: valueSum / weightSum, coverage };
}

type Rgb = [number, number, number];

/** Band colours at the AQI where each band peaks; colours blend linearly between them. */
const COLOR_STOPS: [aqi: number, color: Rgb][] = [
  [0, [0x00, 0xe4, 0x00]],
  [50, [0x00, 0xe4, 0x00]],
  [100, [0xff, 0xff, 0x00]],
  [150, [0xff, 0x7e, 0x00]],
  [200, [0xff, 0x00, 0x00]],
  [300, [0x8f, 0x3f, 0x97]],
  [400, [0x7e, 0x00, 0x23]],
];

/** Overlay opacity rises with AQI: clean air is a faint wash, polluted air stands out. */
const MIN_ALPHA = 0.12;
const MAX_ALPHA = 0.62;

/** Colour and opacity for an AQI value, blended smoothly between the US EPA band colours. */
export function aqiColor(aqi: number): { rgb: Rgb; alpha: number } {
  const value = Math.max(0, aqi);
  let rgb = COLOR_STOPS[COLOR_STOPS.length - 1][1];
  for (let index = 1; index < COLOR_STOPS.length; index++) {
    const [upperAqi, upper] = COLOR_STOPS[index];
    if (value <= upperAqi) {
      const [lowerAqi, lower] = COLOR_STOPS[index - 1];
      const t = (value - lowerAqi) / (upperAqi - lowerAqi);
      rgb = [0, 1, 2].map((channel) => Math.round(lower[channel] + (upper[channel] - lower[channel]) * t)) as Rgb;
      break;
    }
  }
  const alpha = MIN_ALPHA + (MAX_ALPHA - MIN_ALPHA) * Math.min(value / 300, 1);
  return { rgb, alpha };
}

/** Grid size of the heatmap image. The map smooths it further when it scales the image. */
export const HEATMAP_GRID = 140;

/** RGBA pixels for the heatmap image over `bounds`, top row first (north at the top). */
export function heatmapPixels(stations: MeasuredStation[], [west, south, east, north]: Bounds, size = HEATMAP_GRID): Uint8ClampedArray<ArrayBuffer> {
  const pixels = new Uint8ClampedArray(size * size * 4);
  for (let row = 0; row < size; row++) {
    const latitude = north - ((row + 0.5) / size) * (north - south);
    for (let column = 0; column < size; column++) {
      const longitude = west + ((column + 0.5) / size) * (east - west);
      const sample = interpolateAqi(stations, [longitude, latitude]);
      if (!sample || sample.coverage === 0) continue;
      const { rgb, alpha } = aqiColor(sample.aqi);
      const offset = (row * size + column) * 4;
      pixels[offset] = rgb[0];
      pixels[offset + 1] = rgb[1];
      pixels[offset + 2] = rgb[2];
      pixels[offset + 3] = Math.round(alpha * sample.coverage * 255);
    }
  }
  return pixels;
}
