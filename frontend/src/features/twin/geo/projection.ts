/**
 * WGS84 → local scene coordinates.
 *
 * Strategy: a local tangent-plane (equirectangular) approximation around a
 * fixed study-area origin. Over a few kilometres the error is far below a
 * metre, which is well within the accuracy of the data itself.
 *
 *   x (east)  = Δlongitude · cos(origin latitude) · metres-per-degree / METRES_PER_UNIT
 *   z (south) = −Δlatitude · metres-per-degree / METRES_PER_UNIT
 *   y         = up
 *
 * One scene unit is 10 metres. The origin is a demo reference point inside the
 * Jeedimetla study area; it is NOT an authoritative pilot boundary (AGENTS.md §11).
 */
import type { GeoPoint } from '../contracts/types';

export const METRES_PER_UNIT = 10;
export const STUDY_ORIGIN: GeoPoint = { latitude: 17.5132, longitude: 78.4561 };
/** Half-width of the rendered study area in scene units (2.6 km each way). */
export const SCENE_HALF_EXTENT = 260;

const M_PER_DEG_LAT = 110_574;
const M_PER_DEG_LON_EQUATOR = 111_320;

export interface ScenePoint {
  x: number;
  z: number;
}

export function toScene(point: GeoPoint, origin: GeoPoint = STUDY_ORIGIN): ScenePoint {
  const cosLat = Math.cos((origin.latitude * Math.PI) / 180);
  const x = ((point.longitude - origin.longitude) * cosLat * M_PER_DEG_LON_EQUATOR) / METRES_PER_UNIT;
  const z = (-(point.latitude - origin.latitude) * M_PER_DEG_LAT) / METRES_PER_UNIT;
  return { x, z };
}

export function toGeo(p: ScenePoint, origin: GeoPoint = STUDY_ORIGIN): GeoPoint {
  const cosLat = Math.cos((origin.latitude * Math.PI) / 180);
  return {
    latitude: origin.latitude - (p.z * METRES_PER_UNIT) / M_PER_DEG_LAT,
    longitude: origin.longitude + (p.x * METRES_PER_UNIT) / (cosLat * M_PER_DEG_LON_EQUATOR),
  };
}

export function isInsideStudyArea(point: GeoPoint, halfExtent = SCENE_HALF_EXTENT): boolean {
  const { x, z } = toScene(point);
  return Math.abs(x) <= halfExtent && Math.abs(z) <= halfExtent;
}

export function metresToUnits(m: number): number {
  return m / METRES_PER_UNIT;
}

/** Straight-line distance in metres between two scene points (not road distance). */
export function straightLineMetres(a: ScenePoint, b: ScenePoint): number {
  return Math.hypot(a.x - b.x, a.z - b.z) * METRES_PER_UNIT;
}
