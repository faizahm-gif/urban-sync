import { describe, expect, it, vi } from 'vitest';
import type { Facility, Incident, TaskDetail } from '../api/generated';
import { createClient } from '../api/client';
import { buildServerScene, fetchServerScene, routeForRecord } from './serverScene';

const at = '2026-12-01T12:00:00.000Z';
const incident = (id: number, located = true): Incident => ({
  incidentId: id,
  reporterId: 1,
  description: `Incident ${id}`,
  ...(located ? { location: { latitude: 17.5175, longitude: 78.449 }, locationSource: 'manualPin' as const } : {}),
  reportSource: 'app',
  status: 'submitted',
  createdAt: at,
  updatedAt: at,
});
const facility: Facility = {
  facilityId: 1,
  name: 'Plant',
  type: 'cdProcessor',
  acceptedCategories: ['mixedCd'],
  location: { latitude: 17.524, longitude: 78.452 },
  serviceRadiusMetres: 25000,
  capacityUnit: 't/day',
  verified: false,
  active: true,
  infoSource: 'news',
};
const task = (id: number, incidentIds: number[]): TaskDetail => ({
  task: { taskId: id, title: `Task ${id}`, description: '', status: 'inProgress', createdById: 2, assigneeId: 4, createdAt: at, updatedAt: at },
  history: [],
  incidentIds,
  evidenceMediaIds: [],
});

describe('buildServerScene', () => {
  it('maps server records into twin records with prefixed ids', () => {
    const { scene, unplaced } = buildServerScene({ incidents: [incident(3)], facilities: [facility], tasks: [task(1, [3])], isDemoData: false });
    expect(unplaced).toBe(0);
    expect(scene.incidents[0]).toMatchObject({ id: 'incident-3', category: 'unknown', priority: 'normal', confidence: null, assignedTaskId: 'task-1', dataSource: 'record' });
    expect(scene.facilities[0]).toMatchObject({ id: 'facility-1', dataSource: 'record' });
    expect(scene.tasks[0]).toMatchObject({ id: 'task-1', incidentId: 'incident-3', assigneeLabel: 'Operator #4' });
    expect(scene.tasks[0]!.location).toEqual(scene.incidents[0]!.location);
  });

  it('labels everything simulated when the server reports demo data', () => {
    const { scene } = buildServerScene({ incidents: [incident(3)], facilities: [facility], tasks: [], isDemoData: true });
    expect(scene.serverDemo).toBe(true);
    expect([...scene.incidents, ...scene.facilities].every((r) => r.dataSource === 'simulated')).toBe(true);
  });

  it('keeps sensors, risk zones and equipment simulated (no server endpoints yet)', () => {
    const { scene } = buildServerScene({ incidents: [], facilities: [], tasks: [], isDemoData: false });
    expect(scene.sensors.length).toBeGreaterThan(0);
    expect([...scene.sensors, ...scene.riskZones, ...scene.equipment].every((r) => r.dataSource === 'simulated')).toBe(true);
  });

  it('counts records it cannot place instead of inventing locations', () => {
    const { scene, unplaced } = buildServerScene({ incidents: [incident(4, false)], facilities: [], tasks: [task(2, [4])], isDemoData: false });
    expect(scene.incidents).toHaveLength(0);
    expect(scene.tasks).toHaveLength(0);
    expect(unplaced).toBe(2);
  });
});

describe('routeForRecord', () => {
  it('links server records to their pages only', () => {
    expect(routeForRecord('incident-3')).toBe('/incidents/3');
    expect(routeForRecord('facility-1')).toBe('/facilities/1');
    expect(routeForRecord('task-2')).toBe('/tasks/2');
    expect(routeForRecord('sensor-1')).toBeNull();
  });
});

describe('fetchServerScene', () => {
  it('calls list endpoints, then task.get for links', async () => {
    const responses: Record<string, unknown> = {
      'incident/list': [{ __className__: 'Incident', ...incident(3), location: 'SRID=4326;POINT(78.449 17.5175)' }],
      'facility/list': [{ __className__: 'Facility', ...facility, location: 'SRID=4326;POINT(78.452 17.524)' }],
      'task/list': [{ __className__: 'Task', ...task(1, [3]).task }],
      'task/get': { __className__: 'TaskDetail', ...task(1, [3]) },
      'analytics/summary': { __className__: 'AnalyticsSummary', incidentCount: 1, incidentsByStatus: [], taskCount: 1, tasksByStatus: [], verifiedMatchCount: 0, materialByState: [], materialUnit: 't', isDemoData: true, generatedAt: at },
    };
    const f = vi.fn(async (url: string) => new Response(JSON.stringify(responses[url.replace('http://s.test/', '')]), { status: 200 }));
    const { scene } = await fetchServerScene(createClient({ baseUrl: 'http://s.test/', fetchImpl: f as unknown as typeof fetch }));
    expect(f.mock.calls.map((c) => c[0])).toContain('http://s.test/task/get');
    expect(scene.incidents[0]?.assignedTaskId).toBe('task-1');
    expect(scene.serverDemo).toBe(true);
  });
});

describe('fetchAllPages', () => {
  it('pages until a short page arrives', async () => {
    const { fetchAllPages, PAGE_SIZE } = await import('./serverScene');
    const load = vi.fn(async ({ offset }: { limit: number; offset: number }) => (offset === 0 ? Array(PAGE_SIZE).fill(1) : [1, 1]));
    const all = await fetchAllPages(load);
    expect(all).toHaveLength(PAGE_SIZE + 2);
    expect(load).toHaveBeenCalledTimes(2);
    expect(load.mock.calls[1]![0]).toEqual({ limit: PAGE_SIZE, offset: PAGE_SIZE });
  });
});
