/**
 * Builds the twin's scene from Serverpod records.
 *
 * Incidents, facilities and tasks come from the server. The server has no sensor,
 * risk-zone or equipment endpoints yet, so those layers come from the simulated fixture,
 * and every one of those records stays labelled `simulated`.
 *
 * The server's records carry no dataSource of their own. When analytics.summary says
 * isDemoData, they are labelled `simulated`; otherwise they are labelled `record` (a
 * stored server record, never presented as a live sensor).
 */
import type { EndpointMethods, Facility as ServerFacility, Incident as ServerIncident, TaskDetail } from '../api/generated';
import type { DataSource, Facility, Incident, SceneData, Task } from '../contracts/types';
import { SIMULATED_SCENE } from '../mock/simulatedScene';
import { fetchAllPages } from '../lib/paging';

export const incidentKey = (id: number) => `incident-${id}`;
export const facilityKey = (id: number) => `facility-${id}`;
export const taskKey = (id: number) => `task-${id}`;

/** Twin id → app route for the authoritative record page. */
export function routeForRecord(id: string): string | null {
  const m = id.match(/^(incident|facility|task)-(\d+)$/);
  if (!m) return null;
  const [, kind, n] = m;
  return kind === 'incident' ? `/incidents/${n}` : kind === 'facility' ? `/facilities/${n}` : `/tasks/${n}`;
}

export interface ServerSceneInput {
  incidents: ServerIncident[];
  facilities: ServerFacility[];
  tasks: TaskDetail[];
  isDemoData: boolean;
}

export interface ServerSceneResult {
  scene: SceneData;
  /** Server records the twin cannot place (no location yet, e.g. phone reports). */
  unplaced: number;
}

export function buildServerScene(input: ServerSceneInput): ServerSceneResult {
  const source: DataSource = input.isDemoData ? 'simulated' : 'record';
  let unplaced = 0;

  const taskByIncident = new Map<number, number>();
  for (const t of input.tasks) for (const iid of t.incidentIds) if (!taskByIncident.has(iid)) taskByIncident.set(iid, t.task.taskId);

  const incidents: Incident[] = [];
  const incidentLocation = new Map<number, Incident['location']>();
  for (const i of input.incidents) {
    if (!i.location) {
      unplaced++;
      continue;
    }
    incidentLocation.set(i.incidentId, i.location);
    const taskId = taskByIncident.get(i.incidentId);
    incidents.push({
      id: incidentKey(i.incidentId),
      kind: 'incident',
      location: i.location,
      dataSource: source,
      status: i.status,
      category: i.category ?? 'unknown',
      // The server has no priority field yet; it is not invented here.
      priority: 'normal',
      description: i.description,
      confidence: null,
      reportedAt: i.createdAt,
      accuracyMetres: i.accuracyMetres ?? null,
      locationSource: i.locationSource ?? undefined,
      assignedTaskId: taskId ? taskKey(taskId) : null,
    });
  }

  const facilities: Facility[] = input.facilities.map((f) => ({
    id: facilityKey(f.facilityId),
    kind: 'facility',
    location: f.location,
    dataSource: source,
    name: f.name,
    type: f.type,
    acceptedCategories: f.acceptedCategories,
    verified: f.verified,
    active: f.active,
    capacity: f.capacity ?? null,
    capacityUnit: f.capacityUnit,
    infoSource: f.infoSource,
  }));

  const tasks: Task[] = [];
  for (const d of input.tasks) {
    // Tasks have no location of their own: they sit at their first placed incident.
    const incidentId = d.incidentIds.find((id) => incidentLocation.has(id));
    if (incidentId === undefined) {
      unplaced++;
      continue;
    }
    tasks.push({
      id: taskKey(d.task.taskId),
      kind: 'task',
      location: incidentLocation.get(incidentId)!,
      dataSource: source,
      title: d.task.title,
      status: d.task.status,
      incidentId: incidentKey(incidentId),
      facilityId: null,
      assigneeLabel: d.task.assigneeId != null ? `Operator #${d.task.assigneeId}` : null,
      dueAt: d.task.dueAt ?? null,
    });
  }

  return {
    scene: {
      areaName: 'Jeedimetla study area',
      generatedAt: new Date().toISOString(),
      serverDemo: input.isDemoData,
      incidents,
      facilities,
      tasks,
      sensors: SIMULATED_SCENE.sensors,
      riskZones: SIMULATED_SCENE.riskZones,
      equipment: SIMULATED_SCENE.equipment,
    },
    unplaced,
  };
}

/** Fetches everything the twin shows. Task details are needed for incident links. */
export async function fetchServerScene(api: EndpointMethods): Promise<ServerSceneResult> {
  const [incidents, facilities, tasks, summary] = await Promise.all([
    fetchAllPages((page) => api.incident.list(page)),
    fetchAllPages((page) => api.facility.list(page)),
    fetchAllPages((page) => api.task.list(page)),
    api.analytics.summary(),
  ]);
  const details = await Promise.all(tasks.map((t) => api.task.get({ taskId: t.taskId })));
  return buildServerScene({ incidents, facilities, tasks: details, isDemoData: summary.isDemoData });
}

/** The server rejects list limits outside 1..200 ("limit must be between 1 and 200"). */
export { fetchAllPages, PAGE_SIZE } from '../lib/paging';
