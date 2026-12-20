/**
 * Procedural, deterministic layout for a Hyderabad-inspired neighbourhood.
 *
 * APPROXIMATE DEMO GEOMETRY: the street grid, plots and buildings are generated
 * from a seed. They are not surveyed footprints of the real study area
 * (AGENTS.md §9 — "no invented precise building locations").
 *
 * Units: 1 scene unit = 10 m. x = east, z = south, y = up.
 */
import { SCENE_HALF_EXTENT, type ScenePoint } from '../geo/projection';

export type Zone = 'residential' | 'apartments' | 'commercial' | 'industrial' | 'park' | 'emptyPlot' | 'site' | 'facility';
export type BuildingKind = 'house' | 'apartment' | 'commercial' | 'shed' | 'tower';

export interface Rect {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}

export interface Block extends Rect {
  zone: Zone;
}

export interface Building {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  kind: BuildingKind;
  color: string;
}

export interface Road {
  axis: 'x' | 'z';
  /** Position on the perpendicular axis (x for north–south roads). */
  at: number;
  width: number;
  from: number;
  to: number;
  major: boolean;
}

export interface Tree {
  x: number;
  z: number;
  s: number;
}

export interface Light {
  x: number;
  z: number;
  /** Rotation (radians) of the lamp arm, pointing at the carriageway. */
  rot: number;
}

export interface Dash {
  x: number;
  z: number;
  len: number;
  axis: 'x' | 'z';
}

export interface RoofItem {
  x: number;
  y: number;
  z: number;
  s: number;
}

export interface Reserved {
  id: string;
  kind: 'facility' | 'site';
  at: ScenePoint;
}

export interface Lot extends Rect {
  id: string;
  kind: 'facility' | 'site';
  /** The record's own position; compounds are centred as close to it as the lot allows. */
  at: ScenePoint;
}

export interface CityLayout {
  extent: number;
  roads: Road[];
  blocks: Block[];
  buildings: Building[];
  roofTanks: RoofItem[];
  roofRooms: Building[];
  trees: Tree[];
  lights: Light[];
  dashes: Dash[];
  lots: Lot[];
}

// ---------------------------------------------------------------------------

/** Mulberry32: small, fast, deterministic PRNG. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FLOOR = 0.32; // 3.2 m storey

const RES_COLORS = ['#6a707a', '#7a7266', '#68756c', '#7d6c69', '#6b7486', '#837a63', '#8a877f', '#6a6772', '#7d7262', '#8c8577'];
const COM_COLORS = ['#56626e', '#5f6b78', '#525b64', '#6b737e', '#5c626b'];
const APT_COLORS = ['#7c8088', '#868a91', '#767c84', '#8f8a80'];
const SHED_COLORS = ['#646b73', '#71777f', '#5c6269', '#726e67'];

interface Options {
  seed?: number;
  extent?: number;
  reserved?: Reserved[];
}

export function generateCity(opts: Options = {}): CityLayout {
  const extent = opts.extent ?? SCENE_HALF_EXTENT;
  const rand = rng(opts.seed ?? 1729);
  const r = (a: number, b: number) => a + rand() * (b - a);
  const pick = <T>(list: readonly T[]): T => list[Math.floor(rand() * list.length)]!;

  // ---- Street grid -------------------------------------------------------
  // North–south arterial on x = 0, an east–west major road near z = -10,
  // secondary roads every 30–46 units.
  const roads: Road[] = [];
  const linePositions = (major: number): number[] => {
    const out = [major];
    let p = major;
    while (p < extent - 20) out.push((p += r(30, 46)));
    p = major;
    while (p > -extent + 20) out.unshift((p -= r(30, 46)));
    return out;
  };
  const xs = linePositions(0);
  const zs = linePositions(-10);
  xs.forEach((x, i) =>
    roads.push({
      axis: 'z',
      at: x,
      width: x === 0 ? 3.6 : i % 3 === 0 ? 2.0 : 1.5,
      from: -extent,
      to: extent,
      major: x === 0,
    }),
  );
  zs.forEach((z, i) =>
    roads.push({
      axis: 'x',
      at: z,
      width: z === -10 ? 2.6 : i % 3 === 0 ? 1.9 : 1.4,
      from: -extent,
      to: extent,
      major: z === -10,
    }),
  );
  const roadX = roads.filter((d) => d.axis === 'z');
  const roadZ = roads.filter((d) => d.axis === 'x');

  // ---- Blocks ------------------------------------------------------------
  const edges = (list: Road[]) => {
    const out: { a: number; b: number; aRoad?: Road; bRoad?: Road }[] = [];
    const sorted = [...list].sort((p, q) => p.at - q.at);
    let prev = -extent;
    let prevRoad: Road | undefined;
    for (const road of sorted) {
      out.push({ a: prev, b: road.at - road.width / 2, aRoad: prevRoad, bRoad: road });
      prev = road.at + road.width / 2;
      prevRoad = road;
    }
    out.push({ a: prev, b: extent, aRoad: prevRoad });
    return out.filter((e) => e.b - e.a > 4);
  };

  const reserved = (opts.reserved ?? []).filter(
    (s) => Math.abs(s.at.x) < extent - 10 && Math.abs(s.at.z) < extent - 10,
  );
  const blocks: Block[] = [];
  const lots: Lot[] = [];
  const buildings: Building[] = [];
  const roofTanks: RoofItem[] = [];
  const roofRooms: Building[] = [];
  const trees: Tree[] = [];

  const distToRect = (p: ScenePoint, rc: Rect) =>
    Math.hypot(Math.max(rc.x0 - p.x, 0, p.x - rc.x1), Math.max(rc.z0 - p.z, 0, p.z - rc.z1));
  // Records often sit on a road edge, so each reserved point claims the
  // nearest block (within a few units) rather than only the block it is in.
  const claimFor = (rc: Rect, all: Rect[]) =>
    reserved.find((s) => {
      const d = distToRect(s.at, rc);
      if (d > 4) return false;
      return all.every((other) => other === rc || distToRect(s.at, other) >= d);
    });

  const cells: { rect: Rect; ex: ReturnType<typeof edges>[number]; ez: ReturnType<typeof edges>[number] }[] = [];
  for (const ex of edges(roadX)) for (const ez of edges(roadZ)) cells.push({ rect: { x0: ex.a, x1: ex.b, z0: ez.a, z1: ez.b }, ex, ez });
  const rects = cells.map((c) => c.rect);

  for (const { rect, ex, ez } of cells) {
    {
      const cx = (rect.x0 + rect.x1) / 2;
      const cz = (rect.z0 + rect.z1) / 2;
      const touchesArterial = ex.aRoad?.major || ex.bRoad?.major || ez.aRoad?.major || ez.bRoad?.major;

      const claim = claimFor(rect, rects);
      let zone: Zone;
      if (claim) zone = claim.kind;
      else if ((cx > 110 && cz < -20) || (cx < -150 && cz > 150)) zone = rand() < 0.12 ? 'emptyPlot' : 'industrial';
      else if (touchesArterial) zone = rand() < 0.08 ? 'emptyPlot' : 'commercial';
      else {
        const v = rand();
        zone = v < 0.07 ? 'park' : v < 0.12 ? 'emptyPlot' : v < 0.22 ? 'apartments' : 'residential';
      }
      blocks.push({ ...rect, zone });

      const inner: Rect = { x0: rect.x0 + 0.6, x1: rect.x1 - 0.6, z0: rect.z0 + 0.6, z1: rect.z1 - 0.6 };
      switch (zone) {
        case 'facility':
        case 'site':
          lots.push({ ...inner, id: claim!.id, kind: zone, at: claim!.at });
          break;
        case 'park':
          fillPark(inner);
          break;
        case 'emptyPlot':
          // Leave bare; a few scrubby trees on the edge.
          for (let i = 0; i < 6; i++) trees.push({ x: r(inner.x0, inner.x1), z: inner.z0 + r(0, 1.5), s: r(0.45, 0.7) });
          break;
        case 'industrial':
          fillIndustrial(inner);
          break;
        case 'apartments':
          fillApartments(inner);
          break;
        default:
          fillPlots(inner, zone === 'commercial');
      }
    }
  }

  function addBuilding(b: Building, roofDetail: boolean) {
    buildings.push(b);
    if (!roofDetail) return;
    if (rand() < 0.6) {
      // Black water tanks — a near-universal rooftop detail in Hyderabad.
      const s = r(0.85, 1.2);
      roofTanks.push({ x: b.x + r(-b.w / 3, b.w / 3), y: b.h, z: b.z + r(-b.d / 3, b.d / 3), s });
    }
    if (rand() < 0.35 && b.w > 1.2 && b.d > 1.2) {
      const w = Math.min(0.9, b.w * 0.35);
      roofRooms.push({ x: b.x + b.w * 0.2, z: b.z - b.d * 0.2, w, d: w * 0.9, h: b.h + 0.26, kind: b.kind, color: b.color });
    }
  }

  function fillPlots(rc: Rect, commercial: boolean) {
    const w = rc.x1 - rc.x0;
    const d = rc.z1 - rc.z0;
    // Split the block along a service lane so plots stay realistic in depth.
    const alongX = w >= d;
    const halves: Rect[] = [];
    const span = alongX ? d : w;
    if (span > 16) {
      const mid = alongX ? (rc.z0 + rc.z1) / 2 : (rc.x0 + rc.x1) / 2;
      const lane = 0.45;
      if (alongX) halves.push({ ...rc, z1: mid - lane }, { ...rc, z0: mid + lane });
      else halves.push({ ...rc, x1: mid - lane }, { ...rc, x0: mid + lane });
    } else halves.push(rc);

    for (const h of halves) {
      const hw = h.x1 - h.x0;
      const hd = h.z1 - h.z0;
      const frontageAxisX = hw >= hd;
      const depth = frontageAxisX ? hd : hw;
      const rows = depth > 7 ? 2 : 1;
      const rowDepth = depth / rows;
      for (let row = 0; row < rows; row++) {
        let p = frontageAxisX ? h.x0 : h.z0;
        const end = frontageAxisX ? h.x1 : h.z1;
        while (p < end - 1) {
          const frontage = Math.min(end - p, commercial ? r(2.2, 4.2) : r(1.6, 2.9));
          if (rand() < 0.06) {
            p += frontage; // open plot / courtyard
            continue;
          }
          const bd = rowDepth * r(0.72, 0.94);
          const bw = frontage - r(0.08, 0.2);
          const floors = commercial ? Math.round(r(3, 8)) : weightedFloors();
          const height = floors * FLOOR + 0.12;
          const rowStart = (frontageAxisX ? h.z0 : h.x0) + row * rowDepth;
          // Row 0 fronts the lower edge, row 1 the upper edge (back to back).
          const off = row === 0 ? rowStart + bd / 2 + 0.05 : rowStart + rowDepth - bd / 2 - 0.05;
          const centre = p + frontage / 2;
          addBuilding(
            frontageAxisX
              ? { x: centre, z: off, w: bw, d: bd, h: height, kind: commercial ? 'commercial' : 'house', color: pick(commercial ? COM_COLORS : RES_COLORS) }
              : { x: off, z: centre, w: bd, d: bw, h: height, kind: commercial ? 'commercial' : 'house', color: pick(commercial ? COM_COLORS : RES_COLORS) },
            !commercial || rand() < 0.3,
          );
          p += frontage;
        }
      }
    }
  }

  function weightedFloors(): number {
    const v = rand();
    if (v < 0.06) return 1;
    if (v < 0.26) return 2;
    if (v < 0.56) return 3;
    if (v < 0.81) return 4;
    if (v < 0.95) return 5;
    return 6;
  }

  function fillApartments(rc: Rect) {
    // Gated community: a few slab towers with open ground and trees.
    const cols = Math.max(1, Math.floor((rc.x1 - rc.x0) / 11));
    const rowsN = Math.max(1, Math.floor((rc.z1 - rc.z0) / 13));
    const cw = (rc.x1 - rc.x0) / cols;
    const ch = (rc.z1 - rc.z0) / rowsN;
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rowsN; j++) {
        const x = rc.x0 + cw * (i + 0.5) + r(-1, 1);
        const z = rc.z0 + ch * (j + 0.5) + r(-1, 1);
        const floors = Math.round(r(9, 22));
        const tall = floors > 16;
        addBuilding(
          { x, z, w: r(3.2, 4.6), d: r(4.5, 6.5), h: floors * FLOOR + 0.2, kind: tall ? 'tower' : 'apartment', color: pick(APT_COLORS) },
          true,
        );
      }
    }
    for (let i = 0; i < 18; i++) {
      trees.push({ x: r(rc.x0 + 0.5, rc.x1 - 0.5), z: rc.z0 + (rand() < 0.5 ? r(0, 1.2) : rc.z1 - rc.z0 - r(0, 1.2)), s: r(0.6, 0.95) });
    }
  }

  function fillIndustrial(rc: Rect) {
    let z = rc.z0 + 1;
    while (z < rc.z1 - 6) {
      const depth = Math.min(rc.z1 - z - 1, r(7, 14));
      let x = rc.x0 + 1;
      while (x < rc.x1 - 6) {
        const width = Math.min(rc.x1 - x - 1, r(8, 18));
        if (rand() > 0.12) {
          addBuilding(
            { x: x + width / 2, z: z + depth / 2, w: width * 0.9, d: depth * 0.85, h: r(0.8, 1.5), kind: 'shed', color: pick(SHED_COLORS) },
            false,
          );
        }
        x += width + 1.2;
      }
      z += depth + 1.4;
    }
  }

  function fillPark(rc: Rect) {
    const n = Math.floor(((rc.x1 - rc.x0) * (rc.z1 - rc.z0)) / 9);
    for (let i = 0; i < n; i++) {
      const x = r(rc.x0 + 0.6, rc.x1 - 0.6);
      const z = r(rc.z0 + 0.6, rc.z1 - 0.6);
      // Keep a cross-shaped footpath clear.
      if (Math.abs(x - (rc.x0 + rc.x1) / 2) < 0.8 || Math.abs(z - (rc.z0 + rc.z1) / 2) < 0.8) continue;
      trees.push({ x, z, s: r(0.6, 1.1) });
    }
  }

  // ---- Street trees, lights and lane markings ------------------------------
  const lights: Light[] = [];
  const dashes: Dash[] = [];
  const blockedByLot = (x: number, z: number) =>
    lots.some((l) => x > l.x0 - 1 && x < l.x1 + 1 && z > l.z0 - 1 && z < l.z1 + 1);

  for (const road of roads) {
    const half = road.width / 2;
    const step = road.major ? 5 : 9;
    for (let t = road.from + 2; t < road.to - 2; t += 1.5) {
      // Dashes (skip intersections roughly by randomness-free modulus).
      if (!road.major && Math.round(t / 1.5) % 2 === 0) {
        dashes.push(road.axis === 'z' ? { x: road.at, z: t, len: 0.7, axis: 'z' } : { x: t, z: road.at, len: 0.7, axis: 'x' });
      }
    }
    for (let t = road.from + 3; t < road.to - 3; t += step) {
      if (road.major) {
        // Median lights both directions, trees along both kerbs.
        lights.push(road.axis === 'z' ? { x: road.at, z: t, rot: 0 } : { x: t, z: road.at, rot: Math.PI / 2 });
        lights.push(road.axis === 'z' ? { x: road.at, z: t, rot: Math.PI } : { x: t, z: road.at, rot: -Math.PI / 2 });
      } else {
        const side = Math.round(t / step) % 2 === 0 ? 1 : -1;
        const px = road.axis === 'z' ? road.at + side * (half + 0.25) : t;
        const pz = road.axis === 'z' ? t : road.at + side * (half + 0.25);
        if (!blockedByLot(px, pz)) {
          const rot = road.axis === 'z' ? (side > 0 ? Math.PI : 0) : side > 0 ? -Math.PI / 2 : Math.PI / 2;
          lights.push({ x: px, z: pz, rot });
        }
      }
    }
    for (let t = road.from + 1.5; t < road.to - 1.5; t += 2.6) {
      for (const side of [-1, 1]) {
        if (rand() > (road.major ? 0.8 : 0.4)) continue;
        const off = half + 0.32;
        const x = road.axis === 'z' ? road.at + side * off : t + r(-0.4, 0.4);
        const z = road.axis === 'z' ? t + r(-0.4, 0.4) : road.at + side * off;
        if (blockedByLot(x, z) || nearCrossing(x, z)) continue;
        trees.push({ x, z, s: r(0.45, 0.75) });
      }
    }
  }

  function nearCrossing(x: number, z: number) {
    return roadX.some((rd) => Math.abs(x - rd.at) < rd.width / 2 + 0.2) && roadZ.some((rd) => Math.abs(z - rd.at) < rd.width / 2 + 0.2);
  }

  // Lane markings must not run through crossings.
  const filteredDashes = dashes.filter((d) =>
    d.axis === 'z'
      ? !roadZ.some((rd) => Math.abs(d.z - rd.at) < rd.width / 2 + 0.5)
      : !roadX.some((rd) => Math.abs(d.x - rd.at) < rd.width / 2 + 0.5),
  );

  return { extent, roads, blocks, buildings, roofTanks, roofRooms, trees, lights, dashes: filteredDashes, lots };
}
