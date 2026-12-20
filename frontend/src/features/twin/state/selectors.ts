/**
 * Pure derivations from scene + UI state. The 3D layers, the HUD and the
 * fallback list all read from `visibleScene`, so they cannot disagree.
 */
import type { LayerVisibility } from '../contracts/types';
import { allRecords, type Incident, type SceneData, type SceneRecord, type TaskStatus } from '../contracts/types';
import { isInsideStudyArea, toScene } from '../geo/projection';

export interface VisibleScene extends SceneData {
  /** Records whose coordinates fall outside the rendered study area. */
  outside: SceneRecord[];
}

export function visibleScene(scene: SceneData, layers: LayerVisibility): VisibleScene {
  const outside: SceneRecord[] = [];
  const keep = <T extends SceneRecord>(list: T[], on: boolean): T[] => {
    const inside: T[] = [];
    for (const r of list) {
      if (!isInsideStudyArea(r.location)) outside.push(r);
      else if (on) inside.push(r);
    }
    return inside;
  };
  return {
    ...scene,
    incidents: keep(scene.incidents, layers.incidents),
    sensors: keep(scene.sensors, layers.sensors),
    facilities: keep(scene.facilities, layers.facilities),
    tasks: keep(scene.tasks, layers.tasks),
    riskZones: keep(scene.riskZones, layers.riskZones),
    equipment: keep(scene.equipment, layers.equipment),
    outside,
  };
}

const ACTIVE_TASK: ReadonlySet<TaskStatus> = new Set(['approved', 'assigned', 'accepted', 'inProgress', 'blocked']);
const OPEN_INCIDENT = new Set<Incident['status']>([
  'submitted',
  'triaged',
  'underReview',
  'assigned',
  'actionInProgress',
]);

export function isHighPriority(i: Incident): boolean {
  return i.priority === 'high' && OPEN_INCIDENT.has(i.status);
}

export interface HudCounts {
  incidents: number;
  sensors: number;
  highRisk: number;
  activeTasks: number;
}

export function hudCounts(v: VisibleScene): HudCounts {
  return {
    incidents: v.incidents.length,
    sensors: v.sensors.length,
    highRisk: v.riskZones.filter((z) => z.band === 'high').length + v.incidents.filter(isHighPriority).length,
    activeTasks: v.tasks.filter((t) => ACTIVE_TASK.has(t.status)).length,
  };
}

export function findRecord(scene: SceneData, id: string | null): SceneRecord | null {
  if (!id) return null;
  return allRecords(scene).find((r) => r.id === id) ?? null;
}

// ---------------------------------------------------------------------------
// Clustering

/** Camera distance → zoom bucket. Buckets ≥ CLUSTER_FROM_BUCKET cluster markers. */
export const ZOOM_THRESHOLDS = [110, 220, 340] as const;
export const CLUSTER_FROM_BUCKET = 2;

export function zoomBucketFor(distance: number): number {
  let b = 0;
  for (const t of ZOOM_THRESHOLDS) if (distance >= t) b++;
  return b;
}

export function clusterCellSize(bucket: number): number {
  return bucket < CLUSTER_FROM_BUCKET ? 0 : bucket === CLUSTER_FROM_BUCKET ? 45 : 90;
}

export interface Cluster<T> {
  key: string;
  x: number;
  z: number;
  members: T[];
}

/** Grid clustering in scene space. A cell of size 0 returns singletons. */
export function clusterRecords<T extends SceneRecord>(records: T[], cellSize: number): Cluster<T>[] {
  if (cellSize <= 0) {
    return records.map((r) => {
      const p = toScene(r.location);
      return { key: r.id, x: p.x, z: p.z, members: [r] };
    });
  }
  const cells = new Map<string, { sx: number; sz: number; members: T[] }>();
  for (const r of records) {
    const p = toScene(r.location);
    const key = `${Math.floor(p.x / cellSize)}:${Math.floor(p.z / cellSize)}`;
    const cell = cells.get(key) ?? { sx: 0, sz: 0, members: [] };
    cell.sx += p.x;
    cell.sz += p.z;
    cell.members.push(r);
    cells.set(key, cell);
  }
  return [...cells.entries()].map(([key, c]) => ({
    key: c.members.length === 1 ? c.members[0]!.id : `cluster:${key}`,
    x: c.sx / c.members.length,
    z: c.sz / c.members.length,
    members: c.members,
  }));
}
